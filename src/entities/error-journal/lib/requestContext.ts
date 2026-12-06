import type { JournalRequest } from "../model/details";

export function requestContext(request: Request): JournalRequest {
  try {
    const ip =
      request.headers.get("x-real-ip") ??
      request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
    const userAgent = request.headers.get("user-agent");
    return {
      ...(typeof ip === "string" ? { ip: ip.slice(0, 64) } : {}),
      ...(typeof userAgent === "string" ? { userAgent: userAgent.slice(0, 300) } : {}),
    };
  } catch {
    return {};
  }
}
