export const unreadable = Symbol("Unreadable journal field");

export function readProperty(value: unknown, name: PropertyKey): unknown {
  if (value === null || (typeof value !== "object" && typeof value !== "function"))
    return undefined;
  try {
    return Reflect.get(value, name);
  } catch {
    return unreadable;
  }
}

export function readHttpStatus(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 599
    ? value
    : undefined;
}
