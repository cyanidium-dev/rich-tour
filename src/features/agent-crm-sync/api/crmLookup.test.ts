import { beforeEach, expect, it, vi } from "vitest";

import { findAgentCrmId, findAgentCrmIdByEmail } from "./findAgentCrmIdByEmail";

const { read } = vi.hoisted(() => ({
  read: vi.fn<(endpoint: string, payload: unknown) => Promise<unknown>>(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/crm-server", () => ({
  crmRead: read,
  // The same fixtures can exercise the original transport boundary on 80cab6d.
  crmInstance: {
    post: async (endpoint: string, payload: unknown) => ({ data: await read(endpoint, payload) }),
  },
  getCrmToken: async () => "fixture-token",
}));
beforeEach(() => {
  read.mockReset();
});

it.each([
  {},
  { dataArray: null },
  { dataArray: "not-array" },
  { dataArray: [{}] },
  { dataArray: [{ id: null }] },
])("retains an empty email lookup for %j", async (data) => {
  read.mockResolvedValue(data);
  expect(await findAgentCrmIdByEmail("fixture@example.invalid")).toBeNull();
  expect(read).toHaveBeenCalledTimes(1);
});
it("keeps ids from arrays, drops contacts without ids, and treats any deletion row as deleted", async () => {
  read
    .mockResolvedValueOnce({ dataArray: [{}, { id: null }, { id: 1 }, { id: 2 }] })
    .mockResolvedValueOnce({ dataArray: [] })
    .mockResolvedValueOnce({ dataArray: [{}] });
  expect(await findAgentCrmIdByEmail("fixture@example.invalid")).toBe("1");
  expect(read).toHaveBeenCalledTimes(3);
});
it.each([
  {},
  { dataArray: null },
  { dataArray: "not-array" },
  { dataArray: [{}] },
  { dataArray: [{ id: null }] },
])("falls back to email when external id lookup has no id in %j", async (data) => {
  read
    .mockResolvedValueOnce(data)
    .mockResolvedValueOnce({ dataArray: [{ id: 7 }] })
    .mockResolvedValueOnce({});
  expect(await findAgentCrmId({ externalId: "fixture-id", email: "fixture@example.invalid" })).toBe(
    "7",
  );
});
it("returns an external id match without an email request", async () => {
  read.mockResolvedValueOnce({ dataArray: [{ id: 9 }] });
  expect(await findAgentCrmId({ externalId: "fixture-id", email: "fixture@example.invalid" })).toBe(
    "9",
  );
  expect(read).toHaveBeenCalledTimes(1);
});
it("checks deleted contacts one at a time and keeps the active result", async () => {
  let active = 0;
  let peak = 0;
  read.mockImplementation(async (_endpoint, payload) => {
    const filter = (payload as { filter: { deleted?: string; id?: number } }).filter;
    if (!filter.deleted) return { dataArray: [{ id: 1 }, { id: 2 }] };
    active++;
    peak = Math.max(peak, active);
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
    active--;
    return { dataArray: filter.id === 2 ? [{}] : [] };
  });
  expect(await findAgentCrmIdByEmail("fixture@example.invalid")).toBe("1");
  expect(peak).toBe(1);
});
