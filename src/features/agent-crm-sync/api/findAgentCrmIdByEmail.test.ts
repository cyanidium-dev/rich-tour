import { beforeEach, expect, it, vi } from "vitest";

import { crmInstance, getCrmToken } from "@/shared/api/crm-server";

import { CrmIdentityConflictError, findAgentCrmIdByEmail } from "./findAgentCrmIdByEmail";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/crm-server", () => ({
  crmInstance: { post: vi.fn() },
  getCrmToken: vi.fn(),
}));

type Contact = { id: string | number; phones?: string[] };

function respond(contacts: Contact[], deletedIds: (string | number)[] = []) {
  vi.mocked(crmInstance.post).mockImplementation((_url, body) => {
    const filter = (body as { filter: { deleted?: string; id?: string | number } }).filter;
    const dataArray =
      filter.deleted === "1"
        ? deletedIds.includes(filter.id!)
          ? [{ id: filter.id }]
          : []
        : contacts;
    return Promise.resolve({ data: { dataArray } });
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getCrmToken).mockResolvedValue("fixture-token");
});

it("returns the only contact whose phone matches among several active contacts", async () => {
  respond([
    { id: 1, phones: ["+380000000001"] },
    { id: 2, phones: ["0000000002"] },
  ]);
  expect(await findAgentCrmIdByEmail("agent@example.invalid", "+38 000 000 00 02")).toBe("2");
});

it("returns the single active contact when another one is deleted", async () => {
  respond([{ id: 7 }, { id: 8 }], [8]);
  expect(await findAgentCrmIdByEmail("agent@example.invalid")).toBe("7");
});

it("returns null for a single active contact with an empty id", async () => {
  respond([{ id: 0 }]);
  expect(await findAgentCrmIdByEmail("agent@example.invalid")).toBeNull();
});

it("returns null when every contact is deleted", async () => {
  respond([{ id: 7 }], [7]);
  expect(await findAgentCrmIdByEmail("agent@example.invalid")).toBeNull();
});

it("reports a conflict for several active contacts without a single phone match", async () => {
  respond([{ id: 7 }, { id: 8 }]);
  await expect(findAgentCrmIdByEmail("agent@example.invalid")).rejects.toBeInstanceOf(
    CrmIdentityConflictError,
  );
});
