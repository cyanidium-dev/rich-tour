function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Reads computed fields once and returns plain JSON data, or undefined when the details do not
 * serialize to an object (Studio opens only objects) or cannot be serialized at all.
 */
export function snapshotJournalDetails(details: unknown): Record<string, unknown> | undefined {
  if (!isRecord(details)) return undefined;
  try {
    const json = JSON.stringify(details);
    if (typeof json !== "string") return undefined;
    const value: unknown = JSON.parse(json);
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}
