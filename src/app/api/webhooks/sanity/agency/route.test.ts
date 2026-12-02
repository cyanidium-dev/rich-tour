import { encodeSignatureHeader, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { syncAgentToCrm } from "@/features/agent-crm-sync/server";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/features/agent-crm-sync/api/agentSync", () => ({ syncAgentToCrm: vi.fn() }));

const secret = "fixture-webhook-secret-for-security-tests";
const body = JSON.stringify({ _id: "agent.fixture", _type: "agentUser" });
async function request(
  overrides: Record<string, string> = {},
  signingSecret = secret,
  payload = body,
) {
  return new NextRequest("https://example.invalid/api/webhooks/sanity/agency", {
    method: "POST",
    body: payload,
    headers: {
      [SIGNATURE_HEADER_NAME]: await encodeSignatureHeader(payload, Date.now(), signingSecret),
      "sanity-dataset": "users-production",
      "sanity-project-id": "fixture-project",
      ...overrides,
    },
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SANITY_WEBHOOK_SECRET", secret);
  vi.stubEnv("SANITY_PROJECT_ID", "fixture-project");
  vi.stubEnv("SANITY_USERS_DATASET", "users-production");
  vi.mocked(syncAgentToCrm).mockResolvedValue({ status: "skipped", reason: "fixture" });
});
afterEach(() => vi.unstubAllEnvs());
it("returns NOT_CONFIGURED without a webhook secret", async () => {
  vi.stubEnv("SANITY_WEBHOOK_SECRET", "");
  const response = await POST(await request());
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "NOT_CONFIGURED" });
  expect(syncAgentToCrm).not.toHaveBeenCalled();
});
it.each(["missing", "invalid", "other-secret"])(
  "rejects a %s signature, even with the old shared-secret header",
  async (kind) => {
    const req = await request(
      { "x-sanity-secret": secret },
      kind === "other-secret" ? "fixture-other-secret" : secret,
    );
    if (kind === "missing") req.headers.delete(SIGNATURE_HEADER_NAME);
    if (kind === "invalid") req.headers.set(SIGNATURE_HEADER_NAME, "fixture-invalid-signature");
    expect((await POST(req)).status).toBe(401);
    expect(syncAgentToCrm).not.toHaveBeenCalled();
  },
);
const wrongSourceHeaders: Record<string, string>[] = [
  { "sanity-dataset": "production" },
  { "sanity-project-id": "fixture-other-project" },
];
it.each(wrongSourceHeaders)(
  "rejects signed events from another dataset or project",
  async (headers) => {
    const response = await POST(await request(headers));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "WRONG_DATASET" });
    expect(syncAgentToCrm).not.toHaveBeenCalled();
  },
);
it("synchronizes the document id from a correctly signed users event", async () => {
  expect((await POST(await request())).status).toBe(200);
  expect(syncAgentToCrm).toHaveBeenCalledExactlyOnceWith("agent.fixture");
});
it("accepts a signed webhook with a foreign Origin", async () => {
  const req = await request();
  req.headers.set("origin", "https://studio.example");
  expect((await POST(req)).status).toBe(200);
  expect(syncAgentToCrm).toHaveBeenCalledWith("agent.fixture");
});

it.each([
  "null",
  "[]",
  '{"_id":5,"_type":"agentUser"}',
  '{"_id":"agent.fixture","_type":5}',
  '{"_id":"agent.fixture"}',
])("rejects a signed payload %s that does not match the expected fields", async (payload) => {
  const response = await POST(await request({}, secret, payload));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "INVALID_PAYLOAD" });
  expect(syncAgentToCrm).not.toHaveBeenCalled();
});

it.each([{ crmSync: [] }, { crmSync: "" }, { crmSync: { status: 0 } }, { crmLinked: 0 }])(
  "preserves synchronization for optional fields %j",
  async (fields) => {
    const payload = JSON.stringify({ _id: "agent.fixture", _type: "agentUser", ...fields });
    expect((await POST(await request({}, secret, payload))).status).toBe(200);
    expect(syncAgentToCrm).toHaveBeenCalledExactlyOnceWith("agent.fixture");
  },
);

it.each([
  { _type: "agencyUser", crmSync: [] },
  { _type: "agentUser", crmLinked: "yes" },
  { _type: "agentUser", crmSync: { status: 1 } },
])("preserves skipping for optional fields %j", async (fields) => {
  const payload = JSON.stringify({ _id: "agent.fixture", ...fields });
  const response = await POST(await request({}, secret, payload));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, skipped: true });
  expect(syncAgentToCrm).not.toHaveBeenCalled();
});
it("reads empty Sanity fields (null) like missing ones", async () => {
  const payload = JSON.stringify({
    _id: "agent.fixture",
    _type: "agentUser",
    crmLinked: null,
    crmSync: null,
  });
  expect((await POST(await request({}, secret, payload))).status).toBe(200);
  expect(syncAgentToCrm).toHaveBeenCalledExactlyOnceWith("agent.fixture");
});
it.each([{ crmLinked: true }, { crmSync: { status: "failed" } }])(
  "skips a linked agent or a finished sync (%j)",
  async (fields) => {
    const payload = JSON.stringify({ _id: "agent.fixture", _type: "agentUser", ...fields });
    expect(await (await POST(await request({}, secret, payload))).json()).toEqual({
      ok: true,
      skipped: true,
    });
    expect(syncAgentToCrm).not.toHaveBeenCalled();
  },
);
