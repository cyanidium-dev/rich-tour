import "server-only";

import { NextResponse } from "next/server";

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
export function formatKyivDateTime(date: Date): string {
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    kyivTime.formatToParts(date).find((item) => item.type === type)?.value ?? "";
  return `${part("day")}.${part("month")}.${part("year")} ${part("hour")}:${part("minute")}`;
}

class ResendResponseError extends Error {
  constructor(status: number, body: string) {
    super(`Resend responded with ${status}`, { cause: { status, body } });
    this.name = "ResendResponseError";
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

  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [recipient], subject: SUBJECT, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok)
      throw new ResendResponseError(response.status, await response.text().catch(() => ""));
  } catch (error) {
    console.error(
      "Callback email failed:",
      formatErrorDetails(error, [name, phone, message, apiKey]),
    );
    return failure("CALLBACK_SEND_FAILED", 503);
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
