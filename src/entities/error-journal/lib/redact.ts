const hidden = "[приховано]";
const urlUserInfo = /\b([a-z][a-z\d+.-]*:\/\/)[^\s/?#@]*@/gi;

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function variants(secret: string) {
  const encoded = encodeURIComponent(secret);
  return [secret, JSON.stringify(secret).slice(1, -1), encoded, encoded.replace(/%20/g, "+")];
}

/**
 * Replaces every occurrence of the given values, ignoring case, as typed, JSON-escaped or
 * URL-encoded (either hex case, space as %20 or +), and drops credentials from any URL.
 */
export function createRedactor(secrets: Iterable<string>) {
  const values = [
    ...new Set([...secrets].filter((secret) => secret.length > 0).flatMap(variants)),
  ].sort((left, right) => right.length - left.length);
  const pattern = values.length ? new RegExp(values.map(escapeRegExp).join("|"), "gi") : undefined;
  return (text: string) =>
    (pattern ? text.replace(pattern, hidden) : text).replace(urlUserInfo, "$1");
}

export function redactJournalValues(text: string, secrets: readonly string[]) {
  return createRedactor(secrets)(text);
}
