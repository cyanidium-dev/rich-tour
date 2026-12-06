const hidden = "[приховано]";
// Authority up to the last "@" before the path: a URL parser takes that one as the host separator.
// The scheme is bounded so that a long run of letters and dots cannot make the search quadratic.
const urlUserInfo = /((?:\b[a-z][a-z\d+.-]{0,31}:)?\/\/)[^\s/?#]*@/gi;
const privateEnvKey = /password|token|secret|key|login/i;
// Longer values are replaced literally: a regular expression built from them can exceed the limit.
const patternValueLimit = 256;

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

function replaceLiterally(text: string, values: readonly string[]) {
  return values.reduce((result, value) => result.split(value).join(hidden), text);
}

function buildPattern(values: readonly string[]) {
  try {
    return values.length ? new RegExp(values.map(escapeRegExp).join("|"), "gi") : undefined;
  } catch {
    return null;
  }
}

/**
 * Replaces every occurrence of the given values as typed, JSON-escaped or URL-encoded (either hex
 * case, space as %20 or +), in any letter case for values up to 256 characters and in the typed,
 * lower and upper case for longer ones, and drops credentials from any URL. Never throws: if the
 * text cannot be cleaned, the whole text is hidden.
 */
export function createRedactor(secrets: Iterable<string>): (text: string) => string {
  try {
    const values = [
      ...new Set([...secrets].filter((secret) => secret.length > 0).flatMap(variants)),
    ]
      .filter((value) => value.length > 0)
      .sort((left, right) => right.length - left.length);
    const long = values.filter((value) => value.length > patternValueLimit);
    const short = values.filter((value) => value.length <= patternValueLimit);
    const pattern = buildPattern(short);
    return (text) => {
      try {
        const literal = replaceLiterally(text, pattern === null ? values : long);
        let cleaned = literal;
        if (pattern) {
          try {
            cleaned = literal.replace(pattern, hidden);
          } catch {
            cleaned = replaceLiterally(literal, short);
          }
        }
        return cleaned.replace(urlUserInfo, "$1");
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

/** Hides the site's private settings wherever they occur in a text. */
export function privateSettingsRedactor() {
  return createRedactor(privateEnvSecrets());
}
