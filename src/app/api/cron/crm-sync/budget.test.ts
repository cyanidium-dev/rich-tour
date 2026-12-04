import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { GET } from "./route";

const { findAgents, sync } = vi.hoisted(() => ({
  findAgents: vi.fn<(limit: number) => Promise<{ _id: string }[]>>(),
  sync: vi.fn<(id: string) => Promise<{ status: "synced"; crmId: string }>>(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/features/agent-crm-sync/server", () => ({
  findAgentsReadyForSync: findAgents,
  syncAgentToCrm: sync,
}));
const start = new Date("2026-12-04T10:00:00Z").getTime();
const request = () =>
  new NextRequest("https://example.invalid/api/cron/crm-sync", {
    headers: { authorization: "Bearer fixture-cron-secret" },
  });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(start);
  vi.stubEnv("CRON_SECRET", "fixture-cron-secret");
  findAgents
    .mockReset()
    .mockResolvedValue(Array.from({ length: 4 }, (_, index) => ({ _id: `agent-${index}` })));
  sync.mockReset().mockImplementation((id) => Promise.resolve({ status: "synced", crmId: id }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("processes every selected agent within the budget with deferred zero", async () => {
  const response = await GET(request());
  expect(await response.json()).toMatchObject({ processed: 4, deferred: 0 });
  expect(findAgents).toHaveBeenCalledWith(20);
  expect(sync).toHaveBeenCalledTimes(4);
});
it("defers the remaining agents when 241 seconds have elapsed after the second", async () => {
  sync.mockImplementation((id) => {
    if (id === "agent-1") vi.setSystemTime(start + 241_000);
    return Promise.resolve({ status: "synced", crmId: id });
  });
  const response = await GET(request());
  expect(await response.json()).toEqual({
    processed: 2,
    deferred: 2,
    results: [
      { agentId: "agent-0", status: "synced", crmId: "agent-0" },
      { agentId: "agent-1", status: "synced", crmId: "agent-1" },
    ],
  });
  expect(sync.mock.calls.map(([id]) => id)).toEqual(["agent-0", "agent-1"]);
});
it("allows starting at exactly 240 seconds but stops above that boundary", async () => {
  sync.mockImplementation((id) => {
    vi.setSystemTime(start + (id === "agent-0" ? 240_000 : 240_001));
    return Promise.resolve({ status: "synced", crmId: id });
  });
  expect(await (await GET(request())).json()).toMatchObject({ processed: 2, deferred: 2 });
});
