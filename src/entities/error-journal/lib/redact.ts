import "server-only";

const hidden = "[приховано]";
// Authority up to the last "@" before the path: a URL parser takes that one as the host separator.
// A scheme starts after a character that cannot be part of it, after a percent-encoded one or
// after "+" (a leading space in a query value: "%20https://…", "+https://…"). A scheme-relative
// address counts only at the start of a word, also after such a space, not as "//" inside a URL
// path. The scheme is bounded so that the search cannot become quadratic.
const urlUserInfo =
  /(?:(?:(?<![a-z\d+.-])|(?<=%[0-9a-f]{2}|\+))([a-z][a-z\d+.-]{0,31}:\/\/)|(?<=(?:^|[\s"'`(<[{=,;])(?:\+|%20)*)(\/\/))[^\s/?#]*@/gi;
// The same inside a query parameter, percent-encoded once: "://" is %3A%2F%2F, "@" is %40, and
// the encoded "/", "?" and "#" or a raw "&" end the authority.
const encodedUrlUserInfo =
  /(?:(?:(?<![a-z\d+.-])|(?<=%[0-9a-f]{2}|\+))([a-z][a-z\d+.-]{0,31}%3A%2F%2F)|(?<=[=&?](?:\+|%20)*)(%2F%2F))(?:(?!%2F|%3F|%23)[^\s/?#&])*%40/gi;
const privateEnvKey = /password|token|secret|key|login/i;
// Variants of longer values are found without a regular expression: one built from them can
// exceed the engine limit. The limit applies to the value, not to its longer encoded forms.
const patternValueLimit = 256;
// Shorter settings, such as a login, can be ordinary words or parts of a surname.
const formSettingMinLength = 8;

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function encode(value: string) {
  try {
    return encodeURIComponent(value);
  } catch {
    // A lone UTF-16 surrogate cannot be encoded, so no URL can carry this form of it.
    return undefined;
  }
}

function variants(secret: string) {
  return [secret, secret.toLowerCase(), secret.toUpperCase()].flatMap((form) => {
    const encoded = encode(form);
    return [
      form,
      JSON.stringify(form).slice(1, -1),
      ...(encoded ? [encoded, encoded.replace(/%20/g, "+")] : []),
    ];
  });
}

function uniqueByLength(values: readonly string[]) {
  return [...new Set(values.filter((value) => value.length > 0))].sort(
    (left, right) => right.length - left.length,
  );
}

/**
 * Folds the case of each UTF-16 unit on its own, as a case-insensitive regular expression does.
 * Unlike String#toLowerCase on the whole text, the result does not depend on neighbouring letters
 * (Greek final sigma) and never changes the length, so an exact occurrence stays one after folding.
 */
function foldCase(text: string) {
  // ASCII has no context rules or length changes: lower-case it in one call.
  if (/^[\x00-\x7f]*$/.test(text)) return text.toLowerCase();
  let folded = "";
  for (let index = 0; index < text.length; index += 1) {
    const unit = text.charAt(index);
    const upper = unit.toUpperCase();
    const single = upper.length === 1 ? upper : unit;
    const lower = single.toLowerCase();
    folded += lower.length === 1 ? lower : single;
  }
  return folded;
}

/** A part of the text: a protected value (`value`) or URL credentials only. */
type Span = { start: number; end: number; value: boolean };

/** Occurrences of the values ignoring case, found without a regular expression. */
function literalSpans(folded: string, values: readonly string[]): Span[] {
  const spans: Span[] = [];
  for (const value of values) {
    const needle = foldCase(value);
    for (
      let index = folded.indexOf(needle);
      index >= 0;
      index = folded.indexOf(needle, index + needle.length)
    ) {
      spans.push({ start: index, end: index + needle.length, value: true });
    }
  }
  return spans;
}

function patternSpans(text: string, pattern: RegExp): Span[] {
  return Array.from(text.matchAll(pattern), (match) => {
    const start = match.index ?? 0;
    return { start, end: start + match[0].length, value: true };
  });
}

/** The credentials part of every URL, without its scheme or "//". */
function credentialSpans(text: string): Span[] {
  return [urlUserInfo, encodedUrlUserInfo].flatMap((pattern) =>
    Array.from(text.matchAll(pattern), (match) => {
      const start = (match.index ?? 0) + (match[1] ?? match[2] ?? "").length;
      return { start, end: (match.index ?? 0) + match[0].length, value: false };
    }),
  );
}

/**
 * Overlapping spans are joined. A joined span that holds a protected value is hidden whole, so a
 * value that contains or crosses URL credentials leaves no part of it; credentials alone are
 * removed.
 */
function applySpans(text: string, spans: readonly Span[]) {
  const sorted = [...spans].sort((left, right) => left.start - right.start);
  let result = "";
  let from = 0;
  let current: Span | undefined;
  const flush = (span: Span) => {
    result += text.slice(from, span.start) + (span.value ? hidden : "");
    from = span.end;
  };
  for (const span of sorted) {
    if (current && span.start < current.end) {
      current = {
        start: current.start,
        end: Math.max(current.end, span.end),
        value: current.value || span.value,
      };
      continue;
    }
    if (current) flush(current);
    current = span;
  }
  if (current) flush(current);
  return result + text.slice(from);
}

function stripUrlCredentials(text: string) {
  return applySpans(text, credentialSpans(text));
}

function buildPattern(values: readonly string[]) {
  try {
    return values.length ? new RegExp(values.map(escapeRegExp).join("|"), "gi") : undefined;
  } catch {
    return null;
  }
}

/**
 * Replaces every occurrence of the given values, ignoring case, as typed, JSON-escaped or
 * URL-encoded (from the typed, lower- or upper-case value; either hex case; space as %20 or +),
 * and drops credentials from any URL. Never throws: if the text cannot be cleaned, the whole text
 * is hidden.
 */
export function createRedactor(secrets: Iterable<string>): (text: string) => string {
  try {
    const given = [...secrets].filter((secret) => secret.length > 0);
    const short = uniqueByLength(
      given.filter((secret) => secret.length <= patternValueLimit).flatMap(variants),
    );
    const long = uniqueByLength(
      given.filter((secret) => secret.length > patternValueLimit).flatMap(variants),
    );
    const all = uniqueByLength([...long, ...short]);
    const pattern = buildPattern(short);
    return (text) => {
      try {
        // Protected values and URL credentials are both found in the original text: hiding one
        // first could cut the other apart (a value equal to the scheme hides the URL; removed
        // credentials inside a value leave the rest of it).
        let folded: string | undefined;
        const foldedText = () => (folded ??= foldCase(text));
        const spans = credentialSpans(text);
        if (pattern === null) spans.push(...literalSpans(foldedText(), all));
        else {
          if (long.length) spans.push(...literalSpans(foldedText(), long));
          if (pattern) {
            try {
              spans.push(...patternSpans(text, pattern));
            } catch {
              spans.push(...literalSpans(foldedText(), short));
            }
          }
        }
        // Once more for a URL that the joined text may form.
        return stripUrlCredentials(applySpans(text, spans));
      } catch {
        return hidden;
      }
    };
  } catch {
    return () => hidden;
  }
}

export function redactJournalValues(text: string, secrets: readonly string[]) {
  return createRedactor(secrets)(text);
}

/** Values of the site's private settings that look like credentials. */
export function privateEnvSecrets(): string[] {
  return Object.entries(process.env).flatMap(([key, value]) =>
    value && !key.startsWith("NEXT_PUBLIC_") && privateEnvKey.test(key) ? [value] : [],
  );
}

/**
 * The site's private settings hidden in visitor input: those of 8 characters or more. Shorter ones
 * are left out there: they can be part of an ordinary word.
 */
export function privateSettingValues() {
  return privateEnvSecrets().filter((value) => value.length >= formSettingMinLength);
}

/** Hides the private settings of `privateSettingValues` wherever they occur in a text. */
export function privateSettingsRedactor() {
  return createRedactor(privateSettingValues());
}
