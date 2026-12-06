import type { JournalRequest } from "../model/details";
import { privateSettingValues, redactJournalValues } from "./redact";

/**
 * IP and User-Agent of a request. The given values and the site's private settings (by the rule
 * for visitor input) are hidden before the fields are shortened.
 */
export function requestContext(request: Request, secrets: readonly string[] = []): JournalRequest {
  try {
    const hiddenValues = [...secrets, ...privateSettingValues()];
    const ip =
      request.headers.get("x-real-ip") ??
      request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
    const userAgent = request.headers.get("user-agent");
    return {
      ...(typeof ip === "string" ? { ip: redactJournalValues(ip, hiddenValues).slice(0, 64) } : {}),
      ...(typeof userAgent === "string"
        ? { userAgent: redactJournalValues(userAgent, hiddenValues).slice(0, 300) }
        : {}),
    };
  } catch {
    return {};
  }
}
