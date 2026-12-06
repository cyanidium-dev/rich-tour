import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { revalidatePath, revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { recordWebhookFailure } from "../journal";
import { getInvalidationForType } from "./invalidation";

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    recordWebhookFailure(request, "revalidate", "WEBHOOK_NOT_CONFIGURED", "beforeSignature");
    return NextResponse.json({ error: "NOT_CONFIGURED" }, { status: 500 });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch (error) {
    recordWebhookFailure(request, "revalidate", "WEBHOOK_INVALID_PAYLOAD", "beforeSignature", {
      error,
      secret,
    });
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const signature = request.headers.get(SIGNATURE_HEADER_NAME);
  if (!signature || !(await isValidSignature(rawBody, signature, secret))) {
    recordWebhookFailure(request, "revalidate", "WEBHOOK_BAD_SIGNATURE", "beforeSignature", {
      secret,
    });
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const projectId = process.env.SANITY_PROJECT_ID || "elggedkx";
  const dataset = process.env.SANITY_DATASET || "production";
  if (
    request.headers.get("sanity-project-id") !== projectId ||
    request.headers.get("sanity-dataset") !== dataset
  ) {
    recordWebhookFailure(request, "revalidate", "WEBHOOK_WRONG_DATASET", "afterSignature", {
      secret,
    });
    return NextResponse.json({ error: "WRONG_DATASET" }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch (error) {
    recordWebhookFailure(request, "revalidate", "WEBHOOK_INVALID_PAYLOAD", "afterSignature", {
      error,
      secret,
    });
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || !("_type" in payload)) {
    recordWebhookFailure(request, "revalidate", "WEBHOOK_INVALID_PAYLOAD", "afterSignature", {
      secret,
    });
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  const documentType = payload._type;
  if (typeof documentType !== "string") {
    recordWebhookFailure(request, "revalidate", "WEBHOOK_INVALID_PAYLOAD", "afterSignature", {
      secret,
    });
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  const invalidation = getInvalidationForType(documentType);
  if (!invalidation) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  // Give a newly published change time to reach the Content Lake read API.
  await new Promise((resolve) => setTimeout(resolve, 3000));
  for (const tag of invalidation.tags) revalidateTag(tag, { expire: 0 });
  for (const { path, type } of invalidation.paths) {
    revalidatePath(path, type);
  }

  return NextResponse.json({ ok: true, revalidated: documentType });
}
