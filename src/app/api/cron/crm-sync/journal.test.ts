import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { JournalEvent } from "@/entities/error-journal";

import { GET } from "./route";

const spies = vi.hoisted(() => ({
  record: vi.fn<(event: JournalEvent) => void>(),
  list: vi.fn(),
  sync: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/error-journal/api/record", () => ({ recordJournalEvent: spies.record }));
vi.mock("@/features/agent-crm-sync/server", () => ({
  findAgentsReadyForSync: spies.list,
  syncAgentToCrm: spies.sync,
}));

const secret = "fixture-cron-secret";
function send(authorization = `Bearer ${secret}`) {
  return GET(
    new NextRequest("https://example.invalid/api/cron/crm-sync", {
      headers: { authorization, "x-real-ip": "192.0.2.4" },
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("CRON_SECRET", secret);
});

afterEach(() => {
  expect(JSON.stringify(spies.record.mock.calls)).not.toContain(secret);
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("records unauthorized CRM cron requests and preserves the 401", async () => {
  const response = await send("Bearer incorrect");
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "UNAUTHORIZED" });
  expect(spies.record).toHaveBeenCalledExactlyOnceWith({
    category: "cron",
    code: "CRON_UNAUTHORIZED",
    details: { job: "crm-sync", request: { ip: "192.0.2.4" } },
  });
  expect(spies.list).not.toHaveBeenCalled();
});

it("records a CRM cron failure and throws the original exception", async () => {
  const error = new Error(`Invalid credential ${secret}`);
  spies.list.mockRejectedValue(error);
  await expect(send()).rejects.toBe(error);
  expect(spies.record).toHaveBeenCalledExactlyOnceWith({
    category: "cron",
    code: "CRON_FAILED",
    details: {
      job: "crm-sync",
      error: { name: "Error", message: "Invalid credential [приховано]" },
    },
  });
});

it("records deferred agent IDs and keeps the response counts", async () => {
  const start = new Date("2026-12-06T09:00:00Z");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(start);
  spies.list.mockResolvedValue([
    { _id: "agent.first" },
    { _id: "agent.second" },
    { _id: "agent.third" },
  ]);
  spies.sync.mockImplementation(() => {
    vi.setSystemTime(new Date(start.getTime() + 240_001));
    return { status: "synced", crmId: "fixture-crm-id" };
  });
  const response = await send();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    processed: 1,
    deferred: 2,
    results: [{ agentId: "agent.first", status: "synced", crmId: "fixture-crm-id" }],
  });
  expect(spies.list).toHaveBeenCalledExactlyOnceWith(20);
  expect(spies.sync).toHaveBeenCalledExactlyOnceWith("agent.first");
  expect(spies.record).toHaveBeenCalledExactlyOnceWith({
    category: "cron",
    code: "CRON_DEFERRED",
    details: {
      job: "crm-sync",
      processed: 1,
      deferred: 2,
      agentIds: ["agent.second", "agent.third"],
    },
  });
});
