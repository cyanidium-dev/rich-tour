import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";

import { formatErrorDetails } from "@/shared/lib";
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

// Only fixed-format codes reach the log: provider messages and exception texts may quote the
// request in any form (trimmed, without the phone mask, shortened), which no redaction can catch.
const providerErrorSchema = z.object({ name: z.string().regex(/^[a-z_]{1,64}$/) });
const errorCauseSchema = z.object({
  cause: z.object({ code: z.string().regex(/^[A-Z_]{1,64}$/) }),
});

type SendFailure =
  | { reason: "response"; status: number; providerError?: string }
  | { reason: "timeout" }
  | { reason: "network"; errorName: string; causeCode?: string };

async function responseFailure(response: Response): Promise<SendFailure> {
  const body: unknown = await response.json().catch(() => undefined);
  const provider = providerErrorSchema.safeParse(body);
  return provider.success
    ? { reason: "response", status: response.status, providerError: provider.data.name }
    : { reason: "response", status: response.status };
}

function thrownFailure(error: unknown): SendFailure {
  if (error instanceof Error && error.name === "TimeoutError") return { reason: "timeout" };
  const errorName =
    error instanceof Error && /^[A-Za-z]{1,64}$/.test(error.name) ? error.name : "unknown";
  const cause = errorCauseSchema.safeParse(error);
  return cause.success
    ? { reason: "network", errorName, causeCode: cause.data.cause.code }
    : { reason: "network", errorName };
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

async function loadRecipient(): Promise<string | undefined> {
  try {
    return (await getSiteContacts())?.email?.trim() || undefined;
  } catch (error) {
    console.error("Callback recipient could not be loaded:", formatErrorDetails(error));
    return undefined;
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

  const recipient = await loadRecipient();
  if (!recipient) {
    console.error("Callback email is not configured: recipient");
    return failure("CALLBACK_UNAVAILABLE", 503);
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("Callback email is not configured: RESEND_API_KEY");
    return failure("CALLBACK_UNAVAILABLE", 503);
  }
  const from = process.env.CALLBACK_EMAIL_FROM;
  if (!from) {
    console.error("Callback email is not configured: CALLBACK_EMAIL_FROM");
    return failure("CALLBACK_UNAVAILABLE", 503);
  }

  const { name, phone, message } = parsed.data;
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
    if (!response.ok) sendFailure = await responseFailure(response);
  } catch (error) {
    sendFailure = thrownFailure(error);
  }
  if (sendFailure) {
    console.error("Callback email failed:", JSON.stringify(sendFailure));
    return failure("CALLBACK_SEND_FAILED", 503);
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
