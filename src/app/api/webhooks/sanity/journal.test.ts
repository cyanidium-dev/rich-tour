import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { JournalEvent } from "@/entities/error-journal";

import { POST as agency } from "./agency/route";
import { POST as revalidate } from "./revalidate/route";

const spies = vi.hoisted(() => ({ record: vi.fn<(event: JournalEvent) => void>(), sync: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/error-journal/api/record", () => ({ recordJournalEvent: spies.record }));
vi.mock("@/features/agent-crm-sync/server", () => ({ syncAgentToCrm: spies.sync }));
vi.mock(import("@sanity/webhook"), async (original) => ({
  ...(await original()),
  isValidSignature: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const secret = "fixture-webhook-secret";
const signature = "fixture-webhook-signature";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SANITY_WEBHOOK_SECRET", secret);
  vi.stubEnv("SANITY_REVALIDATE_SECRET", secret);
  vi.stubEnv("SANITY_PROJECT_ID", "offline-fixture");
  vi.stubEnv("SANITY_DATASET", "production");
  vi.stubEnv("SANITY_USERS_DATASET", "users-production");
  vi.mocked(isValidSignature).mockResolvedValue(true);
});

afterEach(() => {
  const recorded = JSON.stringify(spies.record.mock.calls);
  expect(recorded).not.toContain(secret);
  expect(recorded).not.toContain(signature);
  vi.unstubAllEnvs();
});

describe.each([
  {
    route: agency,
    source: "agent-sync",
    dataset: "users-production",
    secretName: "SANITY_WEBHOOK_SECRET",
  },
  {
    route: revalidate,
    source: "revalidate",
    dataset: "production",
    secretName: "SANITY_REVALIDATE_SECRET",
  },
])("the $source webhook journal", ({ route, source, dataset, secretName }) => {
  function request(body = "{}", headers: Record<string, string> = {}) {
    return new NextRequest("https://example.invalid/api/webhooks/sanity/fixture", {
      method: "POST",
      body,
      headers: {
        [SIGNATURE_HEADER_NAME]: signature,
        "sanity-dataset": dataset,
        "sanity-project-id": "offline-fixture",
        ...headers,
      },
    });
  }

  async function check(
    req: NextRequest,
    status: number,
    error: string,
    code: string,
    stage: string,
  ) {
    const response = await route(req);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(spies.record).toHaveBeenCalledOnce();
    expect(spies.record.mock.calls[0]?.[0]).toMatchObject({
      category: "webhook",
      code,
      details: { source, stage },
    });
  }

  it("records a missing configuration before signature verification", async () => {
    vi.stubEnv(secretName, undefined);
    await check(request(), 500, "NOT_CONFIGURED", "WEBHOOK_NOT_CONFIGURED", "beforeSignature");
    expect(isValidSignature).not.toHaveBeenCalled();
  });

  it("records an unreadable body before signature verification", async () => {
    const req = request();
    vi.spyOn(req, "text").mockRejectedValue(new Error(`Unable to read ${secret} ${signature}`));
    await check(req, 400, "INVALID_BODY", "WEBHOOK_INVALID_PAYLOAD", "beforeSignature");
    expect(isValidSignature).not.toHaveBeenCalled();
  });

  it.each([true, false])("records a missing or invalid signature (missing=%s)", async (missing) => {
    vi.mocked(isValidSignature).mockResolvedValue(false);
    await check(
      request("{}", missing ? { [SIGNATURE_HEADER_NAME]: "" } : {}),
      401,
      "UNAUTHORIZED",
      "WEBHOOK_BAD_SIGNATURE",
      "beforeSignature",
    );
  });

  it("records a dataset mismatch and bounds the received headers", async () => {
    const mismatch = "x".repeat(101);
    await check(
      request("{}", { "sanity-dataset": mismatch, "sanity-project-id": signature }),
      400,
      "WRONG_DATASET",
      "WEBHOOK_WRONG_DATASET",
      "afterSignature",
    );
    expect(spies.record.mock.calls[0]?.[0]?.details).toMatchObject({
      dataset: mismatch.slice(0, 100),
      projectId: "[приховано]",
    });
  });

  it.each([
    { body: `invalid ${signature}`, error: "INVALID_JSON" },
    { body: "{}", error: "INVALID_PAYLOAD" },
  ])("records $error after verifying the signature", async ({ body, error }) => {
    await check(request(body), 400, error, "WEBHOOK_INVALID_PAYLOAD", "afterSignature");
    expect(isValidSignature).toHaveBeenCalledExactlyOnceWith(body, signature, secret);
  });

  it("keeps skipped payloads outside the journal", async () => {
    const response = await route(
      request(JSON.stringify({ _id: "fixture", _type: "unknown-fixture" })),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, skipped: true });
    expect(spies.record).not.toHaveBeenCalled();
  });
});
