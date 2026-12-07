export class ScriptError extends Error {}

export function scriptFailure(error: unknown): string {
  if (error instanceof ScriptError) return error.message;
  if (!(error instanceof Error)) return "unknown error";

  const details: string[] = [];
  const statusCode = "statusCode" in error ? error.statusCode : undefined;
  const code = "code" in error ? error.code : undefined;
  if (typeof statusCode === "number" && Number.isInteger(statusCode)) {
    details.push(`HTTP ${statusCode}`);
  }
  if (typeof code === "string" && /^[A-Z][A-Z0-9_]{0,63}$/.test(code)) details.push(code);
  const name = /^[A-Za-z]\w{0,63}$/.test(error.name) ? error.name : "Error";
  return details.length ? `${name} (${details.join(", ")})` : name;
}
