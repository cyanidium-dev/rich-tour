import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";

import { formatErrorDetails } from "@/shared/lib";
import {
  journalErrorDetails,
  recordJournalEvent,
  requestContext,
} from "@/entities/error-journal/server";
import { getSiteContacts } from "@/entities/site-content/server";

import { callBackValidation } from "../model/schema";

const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const SUBJECT = "Зворотний дзвінок з сайту";

const kyivTime = new Intl.DateTimeFormat("uk-UA", {
  timeZone: "Europe/Kyiv",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** DD.MM.YYYY HH:MM in Kyiv, independent of the server time zone. */
function formatKyivDateTime(date: Date): string {
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    kyivTime.formatToParts(date).find((item) => item.type === type)?.value ?? "";
  return `${part("day")}.${part("month")}.${part("year")} ${part("hour")}:${part("minute")}`;
}

// Only codes from these closed lists reach the log. Provider messages, exception texts and any
// other string a response or exception carries may quote the request in any form, so a pattern
// check is not enough: even a code-shaped value can be an echoed name.
// Error names from https://resend.com/docs/api-reference/errors.
const RESEND_ERROR_CODES: ReadonlySet<string> = new Set([
  "application_error",
  "concurrent_idempotent_requests",
  "daily_quota_exceeded",
  "daily_search_quota_exceeded",
  "dns_lookup_failed",
  "email_above_quota",
  "forge_not_enabled",
  "forge_unavailable",
  "invalid_attachment",
  "invalid_idempotency_key",
  "invalid_idempotent_request",
  "invalid_parameter",
  "invalid_permission",
  "method_not_allowed",
  "missing_api_key",
  "missing_required_field",
  "missing_required_parameter",
  "monthly_quota_exceeded",
  "not_found",
  "rate_limit_exceeded",
  "resource_locked",
  "restricted_api_key",
  "return_path_unavailable",
  "service_unavailable",
  "suspended_api_key",
  "validation_error",
]);
// Connection failures that Node's fetch reports in `error.cause.code`.
const NETWORK_CAUSE_CODES: ReadonlySet<string> = new Set([
  "CERT_HAS_EXPIRED",
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EPIPE",
  "ETIMEDOUT",
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_CLOSED",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_SOCKET",
]);

const providerErrorSchema = z.object({ name: z.string() });
const errorCauseSchema = z.object({ cause: z.object({ code: z.string() }) });

type SendFailure =
  | { reason: "response"; status?: number; providerError?: string }
  | { reason: "timeout" }
  | { reason: "network"; causeCode?: string };

function knownCode(value: string, codes: ReadonlySet<string>): string | undefined {
  return codes.has(value) ? value : undefined;
}

/** The HTTP status only when it is one: a substituted response may report anything here. */
function httpStatus(response: Response): number | undefined {
  try {
    const value: unknown = response.status;
    return typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 599
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

async function responseFailure(response: Response): Promise<SendFailure> {
  const status = httpStatus(response);
  const failure: SendFailure =
    status === undefined ? { reason: "response" } : { reason: "response", status };
  try {
    const provider = providerErrorSchema.safeParse(await response.json());
    const providerError = provider.success
      ? knownCode(provider.data.name, RESEND_ERROR_CODES)
      : undefined;
    return providerError ? { ...failure, providerError } : failure;
  } catch {
    return failure;
  }
}

/** Never throws: an exception whose details cannot be read still gets a category. */
function thrownFailure(error: unknown): SendFailure {
  try {
    if (error instanceof Error && error.name === "TimeoutError") return { reason: "timeout" };
    const cause = errorCauseSchema.safeParse(error);
    const causeCode = cause.success
      ? knownCode(cause.data.cause.code, NETWORK_CAUSE_CODES)
      : undefined;
    return causeCode ? { reason: "network", causeCode } : { reason: "network" };
  } catch {
    return { reason: "network" };
  }
}

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function isHoneypot(body: unknown) {
  return (
    typeof body === "object" &&
    body !== null &&
    "website" in body &&
    typeof body.website === "string" &&
    body.website.length > 0
  );
}

async function loadRecipient(): Promise<{ recipient: string | undefined; error?: unknown }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The Sanity contacts document may be missing its configured email.
    return { recipient: (await getSiteContacts())?.email?.trim() || undefined };
  } catch (error) {
    console.error("Callback recipient could not be loaded:", formatErrorDetails(error));
    return { recipient: undefined, error };
  }
}

export async function submitCallbackRequest(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return failure("INVALID_BODY", 400);
  }

  // Bots fill the hidden field; they get the usual answer and no email is sent.
  if (isHoneypot(body)) return NextResponse.json({ ok: true }, { status: 201 });

  const parsed = callBackValidation().safeParse(body);
  if (!parsed.success) return failure("VALIDATION_FAILED", 400);

  const { name, phone, message } = parsed.data;
  const details = { name, phone, message, request: requestContext(request) };
  const { recipient, error } = await loadRecipient();
  if (!recipient) {
    console.error("Callback email is not configured: recipient");
    recordJournalEvent({
      category: "callback",
      code: "CALLBACK_UNAVAILABLE",
      details: {
        ...details,
        missing: "recipient",
        get error() {
          return error === undefined ? undefined : journalErrorDetails(error);
        },
      },
    });
    return failure("CALLBACK_UNAVAILABLE", 503);
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("Callback email is not configured: RESEND_API_KEY");
    recordJournalEvent({
      category: "callback",
      code: "CALLBACK_UNAVAILABLE",
      details: { ...details, missing: "RESEND_API_KEY" },
    });
    return failure("CALLBACK_UNAVAILABLE", 503);
  }
  const from = process.env.CALLBACK_EMAIL_FROM;
  if (!from) {
    console.error("Callback email is not configured: CALLBACK_EMAIL_FROM");
    recordJournalEvent({
      category: "callback",
      code: "CALLBACK_UNAVAILABLE",
      details: { ...details, missing: "CALLBACK_EMAIL_FROM" },
    });
    return failure("CALLBACK_UNAVAILABLE", 503);
  }

  const text = [
    `Ім'я: ${name}`,
    `Телефон: ${phone}`,
    `Повідомлення: ${message.trim() || "—"}`,
    `Час: ${formatKyivDateTime(new Date())}`,
  ].join("\n");

  let sendFailure: SendFailure | undefined;
  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [recipient], subject: SUBJECT, text }),
      signal: AbortSignal.timeout(10_000),
    });
    // Only a real `true` is a success: anything else is reported as a failed send.
    if (response.ok !== true) sendFailure = await responseFailure(response);
  } catch (error) {
    sendFailure = thrownFailure(error);
  }
  if (sendFailure) {
    console.error("Callback email failed:", JSON.stringify(sendFailure));
    recordJournalEvent({
      category: "callback",
      code: "CALLBACK_SEND_FAILED",
      details: { ...details, ...sendFailure },
    });
    return failure("CALLBACK_SEND_FAILED", 503);
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
