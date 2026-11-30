import { timingSafeEqual } from "node:crypto";
import type * as CryptoModule from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { findAgentsReadyForSync } from "@/features/agent-crm-sync/server";

import { GET } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("node:crypto", async (original) => {
  const actual = await original<typeof CryptoModule>();
  return { ...actual, timingSafeEqual: vi.fn(actual.timingSafeEqual) };
});
vi.mock("@/features/agent-crm-sync/api/agentSync", () => ({
  findAgentsReadyForSync: vi.fn(),
  syncAgentToCrm: vi.fn(),
}));

const secret = "fixture-cron-secret";
const request = (value: string) =>
  new NextRequest("https://example.invalid/api/cron/crm-sync", {
    headers: { authorization: `Bearer ${value}` },
  });
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CRON_SECRET", secret);
  vi.mocked(findAgentsReadyForSync).mockResolvedValue([]);
});
afterEach(() => vi.unstubAllEnvs());
it("compares equal-length incorrect cron credentials in constant time", async () => {
  expect((await GET(request("x".repeat(secret.length)))).status).toBe(401);
  expect(timingSafeEqual).toHaveBeenCalledOnce();
  expect(findAgentsReadyForSync).not.toHaveBeenCalled();
});
it("rejects different-length cron credentials before buffer comparison", async () => {
  expect((await GET(request("fixture-short"))).status).toBe(401);
  expect(timingSafeEqual).not.toHaveBeenCalled();
  expect(findAgentsReadyForSync).not.toHaveBeenCalled();
});
it("accepts valid cron credentials using constant-time comparison", async () => {
  expect((await GET(request(secret))).status).toBe(200);
  expect(timingSafeEqual).toHaveBeenCalledOnce();
  expect(findAgentsReadyForSync).toHaveBeenCalledWith(20);
});
it("rejects requests when CRON_SECRET is missing", async () => {
  vi.stubEnv("CRON_SECRET", "");
  expect((await GET(request(secret))).status).toBe(401);
  expect(findAgentsReadyForSync).not.toHaveBeenCalled();
});
