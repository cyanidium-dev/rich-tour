const JSON_LIMIT = 200_000;
const MARKER = "[скорочено]";

function stringify(details: object, maxStringLength: number) {
  return JSON.stringify(details, (_key, value: unknown) =>
    typeof value === "string" && value.length > maxStringLength
      ? `${value.slice(0, maxStringLength - MARKER.length)}${MARKER}`
      : value,
  );
}

export function truncateJournalDetails(details: object) {
  const json = JSON.stringify(details);
  if (typeof json !== "string") throw new TypeError("Invalid journal details");
  if (json.length <= JSON_LIMIT) return json;

  for (
    let length = JSON_LIMIT - MARKER.length;
    length > MARKER.length;
    length = Math.floor(length / 2)
  ) {
    const shortened = stringify(details, length);
    if (shortened.length <= JSON_LIMIT) return shortened;
  }

  // Even an object made entirely of short values can exceed the limit.
  const marker = `"truncated":${JSON.stringify(MARKER)}`;
  const parts: string[] = [];
  let length = marker.length + 2;
  const fields: [string, unknown][] = Object.entries(details);
  for (const [key, value] of fields) {
    if (key === "truncated") continue;
    const encoded = stringify({ [key]: value }, MARKER.length).slice(1, -1);
    if (encoded && length + encoded.length + 1 <= JSON_LIMIT) {
      parts.push(encoded);
      length += encoded.length + 1;
    }
  }
  return `{${[...parts, marker].join(",")}}`;
}
