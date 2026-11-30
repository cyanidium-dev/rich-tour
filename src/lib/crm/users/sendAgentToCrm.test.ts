import { expect, it, vi } from "vitest";

import { postToCrm } from "@/shared/api/crm-server";

import { sendAgentToCrm } from "./sendAgentToCrm";

vi.mock("@/shared/api/crm-server", () => ({ postToCrm: vi.fn() }));

it("does not send companys even when legacy callers supply an agency CRM id", async () => {
  vi.mocked(postToCrm).mockResolvedValue({ dataArray: ["fixture-crm-id"] });
  const input = {
    externalId: "agent.fixture",
    fullName: "Fixture",
    phone: "fixture-phone",
    email: "fixture@example.invalid",
    agencyCrmId: 999,
  };
  expect(await sendAgentToCrm(input)).toBe("fixture-crm-id");
  const [payload] = vi.mocked(postToCrm).mock.calls[0];
  expect(payload).toEqual([
    expect.objectContaining({ externalid: input.externalId, emails: [input.email] }),
  ]);
  expect((payload as object[])[0]).not.toHaveProperty("companys");
});
