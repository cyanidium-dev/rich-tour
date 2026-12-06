const hidden = "[приховано]";
// Authority up to the last "@" before the path: a URL parser takes that one as the host separator.
// A scheme starts after a character that cannot be part of it or after a percent-encoded one
// ("%20https://…"). A scheme-relative address counts only at the start of a word, not as "//"
// inside a URL path. The scheme is bounded so that the search cannot become quadratic.
const urlUserInfo =
  /(?:(?:(?<![a-z\d+.-])|(?<=%[0-9a-f]{2}))([a-z][a-z\d+.-]{0,31}:\/\/)|(?<![^\s"'`(<[{=,;])(\/\/))[^\s/?#]*@/gi;
// The same inside a query parameter, percent-encoded once: "://" is %3A%2F%2F, "@" is %40, and
// the encoded "/", "?" and "#" or a raw "&" end the authority.
const encodedUrlUserInfo =
  /(?:(?:(?<![a-z\d+.-])|(?<=%[0-9a-f]{2}))([a-z][a-z\d+.-]{0,31}%3A%2F%2F)|(?<=[=&?])(%2F%2F))(?:(?!%2F|%3F|%23)[^\s/?#&])*%40/gi;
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

/** Replaces the values ignoring case without a regular expression. */
function replaceIgnoringCase(text: string, values: readonly string[]) {
  let result = text;
  let folded = foldCase(result);
  const foldedHidden = foldCase(hidden);
  for (const value of values) {
    const needle = foldCase(value);
    let index = folded.indexOf(needle);
    if (index < 0) continue;
    let replaced = "";
    let replacedFolded = "";
    let from = 0;
    while (index >= 0) {
      replaced += result.slice(from, index) + hidden;
      replacedFolded += folded.slice(from, index) + foldedHidden;
      from = index + needle.length;
      index = folded.indexOf(needle, from);
    }
    result = replaced + result.slice(from);
    folded = replacedFolded + folded.slice(from);
  }
  return result;
}

function stripUrlCredentials(text: string) {
  return text.replace(urlUserInfo, "$1$2").replace(encodedUrlUserInfo, "$1$2");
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
        // URL credentials go first, while the URL is intact: a hidden value inside a URL (its
        // scheme, for example) would stop it from being recognised. Then once more, for any URL
        // that the replacements put together.
        const input = stripUrlCredentials(text);
        if (pattern === null) return stripUrlCredentials(replaceIgnoringCase(input, all));
        const withoutLong = replaceIgnoringCase(input, long);
        let cleaned = withoutLong;
        if (pattern) {
          try {
            cleaned = withoutLong.replace(pattern, hidden);
          } catch {
            cleaned = replaceIgnoringCase(withoutLong, short);
          }
        }
        return stripUrlCredentials(cleaned);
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
