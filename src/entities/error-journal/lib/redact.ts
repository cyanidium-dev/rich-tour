const hidden = "[приховано]";
// Authority up to the last "@" before the path: a URL parser takes that one as the host separator.
// A scheme-relative address counts only at the start of a word, not as "//" inside a URL path.
// The scheme is bounded so that a long run of letters and dots cannot make the search quadratic.
const urlUserInfo = /(?:\b([a-z][a-z\d+.-]{0,31}:\/\/)|(?<![^\s"'`(<[{=,;])(\/\/))[^\s/?#]*@/gi;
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
 * Replaces the values ignoring case without a regular expression. Lower-casing keeps the length
 * of almost every string, and then positions match; if it does not and a value is present, the
 * whole text is hidden.
 */
function replaceIgnoringCase(text: string, values: readonly string[]) {
  let result = text;
  let lower = result.toLowerCase();
  for (const value of values) {
    const needle = value.toLowerCase();
    let index = lower.indexOf(needle);
    if (index < 0) continue;
    if (lower.length !== result.length) return hidden;
    let replaced = "";
    let from = 0;
    while (index >= 0) {
      replaced += result.slice(from, index) + hidden;
      from = index + needle.length;
      index = lower.indexOf(needle, from);
    }
    result = replaced + result.slice(from);
    lower = result.toLowerCase();
  }
  return result;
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
        if (pattern === null) return replaceIgnoringCase(text, all).replace(urlUserInfo, "$1$2");
        const withoutLong = replaceIgnoringCase(text, long);
        let cleaned = withoutLong;
        if (pattern) {
          try {
            cleaned = withoutLong.replace(pattern, hidden);
          } catch {
            cleaned = replaceIgnoringCase(withoutLong, short);
          }
        }
        return cleaned.replace(urlUserInfo, "$1$2");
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
 * Hides the site's private settings of 8 characters or more wherever they occur in visitor input.
 * Shorter ones are left out there: they can be part of an ordinary word.
 */
export function privateSettingsRedactor() {
  return createRedactor(
    privateEnvSecrets().filter((value) => value.length >= formSettingMinLength),
  );
}
