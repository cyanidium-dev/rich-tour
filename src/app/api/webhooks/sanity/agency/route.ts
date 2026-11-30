import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { syncAgentToCrm } from "@/features/agent-crm-sync/server";

type SanityUserWebhookPayload = {
  _id?: string;
  _type?: string;
  crmLinked?: boolean;
  crmSync?: { status?: string; manualRetryRequestedAt?: string };
};

export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "NOT_CONFIGURED" }, { status: 500 });
  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const signature = req.headers.get(SIGNATURE_HEADER_NAME);
  if (!signature || !(await isValidSignature(rawBody, signature, secret))) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  if (
    req.headers.get("sanity-dataset") !==
      (process.env.SANITY_USERS_DATASET || "users-production") ||
    req.headers.get("sanity-project-id") !== (process.env.SANITY_PROJECT_ID || "elggedkx")
  ) {
    return NextResponse.json({ error: "WRONG_DATASET" }, { status: 400 });
  }

  let payload: SanityUserWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (!payload._id || !payload._type) {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  if (payload._type !== "agentUser" || payload.crmLinked) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const status = payload.crmSync?.status;
  if (status && status !== "pending") {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const result = await syncAgentToCrm(payload._id);
  return NextResponse.json({ ok: true, result });
}
