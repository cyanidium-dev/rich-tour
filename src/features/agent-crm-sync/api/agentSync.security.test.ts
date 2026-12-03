import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { getAgentById, updateAgentUser, type AgentUser } from "@/entities/user/server";

import { findAgentsReadyForSync, syncAgentToCrm } from "./agentSync";
import { findAgentCrmId } from "./findAgentCrmIdByEmail";
import { sendAgentToCrm } from "./sendAgentToCrm";

vi.mock("server-only", () => ({}));
const client = vi.hoisted(() => ({ patch: vi.fn(), fetch: vi.fn() }));
vi.mock("@/shared/api/users-server", () => ({ sanityUsersClient: client }));
vi.mock("@/entities/user/api/repository", () => ({
  getAgentById: vi.fn(),
  updateAgentUser: vi.fn(),
}));
vi.mock("@/features/agent-crm-sync/api/findAgentCrmIdByEmail", () => ({
  findAgentCrmId: vi.fn(),
  CrmIdentityConflictError: class extends Error {},
}));
vi.mock("@/features/agent-crm-sync/api/sendAgentToCrm", () => ({ sendAgentToCrm: vi.fn() }));

const agent: AgentUser = {
  _id: "agent.fixture",
  _rev: "fixture",
  email: "agent@example.invalid",
  companyName: "Fixture",
  legalCompanyName: "Fixture",
  phone: "fixture-phone",
  edrpou: "fixture",
  city: "Fixture",
  taxForm: "fop",
  password: { plain: "fixture-password", hash: "fixture-hash" },
  agencyCrmId: "999",
};
beforeEach(() => {
  vi.resetAllMocks();
  const patch = {
    ifRevisionId: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    commit: vi.fn().mockResolvedValue({}),
  };
  client.patch.mockReturnValue(patch);
  vi.mocked(getAgentById).mockResolvedValue(agent);
});
afterEach(() => vi.restoreAllMocks());
it.each([false, undefined, null])(
  "skips an agent with approval=%s without writes or CRM requests",
  async (isApproved) => {
    vi.mocked(getAgentById).mockResolvedValue({ ...agent, isApproved });
    expect(await syncAgentToCrm(agent._id)).toEqual({ status: "skipped", reason: "NOT_APPROVED" });
    expect(client.patch).not.toHaveBeenCalled();
    expect(updateAgentUser).not.toHaveBeenCalled();
    expect(findAgentCrmId).not.toHaveBeenCalled();
    expect(sendAgentToCrm).not.toHaveBeenCalled();
  },
);
it("selects only approved agents for synchronization", async () => {
  client.fetch.mockResolvedValue([]);
  await findAgentsReadyForSync();
  expect(client.fetch.mock.calls[0]![0]).toMatch(/isApproved\s*==\s*true/);
});
it("does not pass a legacy agency CRM id when synchronizing an approved agent", async () => {
  vi.mocked(getAgentById).mockResolvedValue({ ...agent, isApproved: true });
  vi.mocked(findAgentCrmId).mockResolvedValue(null);
  vi.mocked(sendAgentToCrm).mockResolvedValue("fixture-crm-id");
  vi.mocked(updateAgentUser).mockResolvedValue(agent);
  expect((await syncAgentToCrm(agent._id)).status).toBe("synced");
  expect(vi.mocked(sendAgentToCrm).mock.calls[0]![0]).not.toHaveProperty("agencyCrmId");
});

it.each([
  [0, 1],
  [4, 7],
])("schedules the next retry after stored attempts=%i in %i days", async (storedAttempts, days) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-03T10:00:00.000Z"));
  vi.mocked(getAgentById).mockResolvedValue({
    ...agent,
    isApproved: true,
    crmSync: { status: "failed", attempts: storedAttempts },
  });
  vi.mocked(findAgentCrmId).mockRejectedValue(new Error("fixture failure"));
  try {
    expect(await syncAgentToCrm(agent._id)).toEqual({
      status: "failed",
      reason: "CRM_SYNC_ERROR",
    });
    const patch = client.patch.mock.results[1]!.value as { set: ReturnType<typeof vi.fn> };
    expect(patch.set).toHaveBeenLastCalledWith({
      crmSync: expect.objectContaining({
        attempts: storedAttempts + 1,
        nextRetryAt: new Date(Date.now() + days * 86_400_000).toISOString(),
      }) as unknown,
    });
  } finally {
    vi.useRealTimers();
  }
});

it("stops retrying after the last attempt", async () => {
  vi.mocked(getAgentById).mockResolvedValue({
    ...agent,
    isApproved: true,
    crmSync: { status: "failed", attempts: 5 },
  });
  vi.mocked(findAgentCrmId).mockRejectedValue(new Error("fixture failure"));
  expect(await syncAgentToCrm(agent._id)).toEqual({
    status: "manualReview",
    reason: "CRM_SYNC_ERROR",
  });
  const patch = client.patch.mock.results[1]!.value as { set: ReturnType<typeof vi.fn> };
  expect(patch.set.mock.lastCall![0]).not.toHaveProperty("crmSync.nextRetryAt");
});

it("keeps the invalid date error for a retry index outside the schedule", async () => {
  vi.mocked(getAgentById).mockResolvedValue({
    ...agent,
    isApproved: true,
    crmSync: { status: "failed", attempts: -3 },
  });
  vi.mocked(findAgentCrmId).mockRejectedValue(new Error("fixture failure"));
  await expect(syncAgentToCrm(agent._id)).rejects.toThrow(new RangeError("Invalid time value"));
});
