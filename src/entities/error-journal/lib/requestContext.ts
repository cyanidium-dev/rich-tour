import type { JournalRequest } from "../model/details";

export function redactJournalValues(text: string, secrets: readonly string[]) {
  return secrets.reduce(
    (value, secret) => (secret ? value.split(secret).join("[приховано]") : value),
    text,
  );
}

export function requestContext(request: Request, secrets: readonly string[] = []): JournalRequest {
  try {
    const ip =
      request.headers.get("x-real-ip") ??
      request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
    const userAgent = request.headers.get("user-agent");
    return {
      ...(typeof ip === "string" ? { ip: redactJournalValues(ip, secrets).slice(0, 64) } : {}),
      ...(typeof userAgent === "string"
        ? { userAgent: redactJournalValues(userAgent, secrets).slice(0, 300) }
        : {}),
    };
  } catch {
    return {};
  }
}
