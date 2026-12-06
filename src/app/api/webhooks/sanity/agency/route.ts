import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";

import { syncAgentToCrm } from "@/features/agent-crm-sync/server";

import { recordWebhookFailure } from "../journal";

// Only the fields this route reads; Sanity sends null for an empty field.
const webhookPayloadSchema = z.object({
  _id: z.string().nullish(),
  _type: z.string().nullish(),
  crmLinked: z.unknown().optional(),
  crmSync: z.unknown().optional(),
});

function readSyncStatus(value: unknown): unknown {
  return typeof value === "object" && value !== null && "status" in value
    ? value.status
    : undefined;
}

export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) {
    recordWebhookFailure(req, "agent-sync", "WEBHOOK_NOT_CONFIGURED", "beforeSignature");
    return NextResponse.json({ error: "NOT_CONFIGURED" }, { status: 500 });
  }
  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch (error) {
    recordWebhookFailure(req, "agent-sync", "WEBHOOK_INVALID_PAYLOAD", "beforeSignature", {
      error,
      secret,
    });
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const signature = req.headers.get(SIGNATURE_HEADER_NAME);
  if (!signature || !(await isValidSignature(rawBody, signature, secret))) {
    recordWebhookFailure(req, "agent-sync", "WEBHOOK_BAD_SIGNATURE", "beforeSignature", { secret });
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  if (
    req.headers.get("sanity-dataset") !==
      (process.env.SANITY_USERS_DATASET || "users-production") ||
    req.headers.get("sanity-project-id") !== (process.env.SANITY_PROJECT_ID || "elggedkx")
  ) {
    recordWebhookFailure(req, "agent-sync", "WEBHOOK_WRONG_DATASET", "afterSignature", { secret });
    return NextResponse.json({ error: "WRONG_DATASET" }, { status: 400 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch (error) {
    recordWebhookFailure(req, "agent-sync", "WEBHOOK_INVALID_PAYLOAD", "afterSignature", {
      error,
      secret,
    });
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = webhookPayloadSchema.safeParse(json);
  const payload = parsed.success ? parsed.data : null;
  if (!payload?._id || !payload._type) {
    recordWebhookFailure(req, "agent-sync", "WEBHOOK_INVALID_PAYLOAD", "afterSignature", {
      documentType: payload?._type ?? undefined,
      secret,
    });
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  if (payload._type !== "agentUser" || payload.crmLinked) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const status = readSyncStatus(payload.crmSync);
  if (status && status !== "pending") {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const result = await syncAgentToCrm(payload._id);
  return NextResponse.json({ ok: true, result });
}

export const maxDuration = 300;
