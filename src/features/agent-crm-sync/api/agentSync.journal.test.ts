import { beforeEach, expect, it, vi } from "vitest";

import type { JournalEvent } from "@/entities/error-journal";
import { getAgentById, type AgentUser } from "@/entities/user/server";

import { syncAgentToCrm } from "./agentSync";

const spies = vi.hoisted(() => ({
  record: vi.fn<(event: JournalEvent) => void>(),
  patch: vi.fn(),
  set: vi.fn(),
  commit: vi.fn(),
  revision: vi.fn(),
  find: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/error-journal/api/record", () => ({ recordJournalEvent: spies.record }));
vi.mock("@/shared/api/users-server", () => ({ sanityUsersClient: { patch: spies.patch } }));
vi.mock("@/entities/user/api/repository", () => ({
  getAgentById: vi.fn(),
  updateAgentUser: vi.fn(),
}));
vi.mock("./findAgentCrmIdByEmail", () => ({
  findAgentCrmId: spies.find,
  CrmIdentityConflictError: class extends Error {},
}));
vi.mock("./sendAgentToCrm", () => ({ sendAgentToCrm: vi.fn() }));

const agent: AgentUser = {
  _id: "agent.fixture",
  _rev: "1",
  email: "agent@example.com",
  companyName: "Fixture Touring",
  legalCompanyName: "Fixture Touring LLC",
  phone: "+38 (066) 123-45-67",
  edrpou: "12345678",
  city: "Київ",
  taxForm: "fop",
  password: { plain: "fixture-password", hash: "fixture-hash" },
  isApproved: true,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getAgentById).mockResolvedValue(agent);
  spies.patch.mockReturnValue({ ifRevisionId: spies.revision, set: spies.set });
  spies.revision.mockReturnValue({ set: spies.set });
  spies.set.mockReturnValue({ commit: spies.commit });
  spies.commit.mockResolvedValue({});
});

it("records agents with missing required fields for manual review and keeps the original patch", async () => {
  vi.mocked(getAgentById).mockResolvedValue({
    ...agent,
    phone: "",
    crmSync: { status: "failed", attempts: 2 },
  });
  expect(await syncAgentToCrm(agent._id)).toEqual({
    status: "manualReview",
    reason: "MISSING_REQUIRED_FIELDS",
  });
  expect(spies.patch).toHaveBeenCalledExactlyOnceWith(agent._id);
  expect(spies.set.mock.lastCall?.[0]).toMatchObject({
    crmSync: { status: "manualReview", attempts: 2, lastErrorCode: "MISSING_REQUIRED_FIELDS" },
  });
  expect(spies.record).toHaveBeenCalledOnce();
  expect(spies.record.mock.calls[0]?.[0]).toMatchObject({
    category: "agentSync",
    code: "AGENT_SYNC_MANUAL_REVIEW",
    emailIdentities: [agent.email],
    details: {
      agentId: agent._id,
      email: agent.email,
      attempts: 2,
      status: "manualReview",
      reason: "MISSING_REQUIRED_FIELDS",
    },
  });
});

it.each([
  {
    observed: 422,
    status: "manualReview",
    original: "CRM_HTTP_422",
    reason: "CRM_HTTP_422",
    code: "AGENT_SYNC_MANUAL_REVIEW",
  },
  {
    observed: 500,
    status: "failed",
    original: "CRM_HTTP_500",
    reason: "CRM_HTTP_500",
    code: "AGENT_SYNC_FAILED",
  },
  {
    observed: "422",
    status: "failed",
    original: "CRM_HTTP_422",
    reason: "CRM_SYNC_ERROR",
    code: "AGENT_SYNC_FAILED",
  },
  {
    observed: NaN,
    status: "failed",
    original: "CRM_NETWORK_ERROR",
    reason: "CRM_SYNC_ERROR",
    code: "AGENT_SYNC_FAILED",
  },
])(
  "records $code with $reason while keeping the legacy Sanity patch ($observed)",
  async ({ observed, status, original, reason, code }) => {
    spies.find.mockRejectedValue({
      isAxiosError: true,
      config: { headers: { token: "fixture-private-token" } },
      response: {
        status: observed,
        data: { message: "fixture CRM response", token: "fixture-private-token" },
      },
    });
    expect(await syncAgentToCrm(agent._id)).toEqual({ status, reason: original });
    expect(spies.patch).toHaveBeenCalledTimes(2);
    expect(spies.commit).toHaveBeenCalledTimes(2);
    expect(spies.set.mock.lastCall?.[0]).toMatchObject({
      crmSync: { status, attempts: 1, lastErrorCode: original },
    });
    expect(spies.record).toHaveBeenCalledOnce();
    const event = spies.record.mock.calls[0]?.[0];
    expect(event).toMatchObject({
      category: "agentSync",
      code,
      emailIdentities: [agent.email],
      details: {
        agentId: agent._id,
        email: agent.email,
        attempts: 1,
        status,
        reason,
        error: { response: { message: "fixture CRM response", token: "[приховано]" } },
      },
    });
    expect(JSON.stringify(event)).not.toContain("fixture-private-token");
  },
);

it("leaves skipped agents outside the sync journal", async () => {
  vi.mocked(getAgentById).mockResolvedValue({ ...agent, isApproved: false });
  expect(await syncAgentToCrm(agent._id)).toEqual({ status: "skipped", reason: "NOT_APPROVED" });
  expect(spies.record).not.toHaveBeenCalled();
  expect(spies.patch).not.toHaveBeenCalled();
});
