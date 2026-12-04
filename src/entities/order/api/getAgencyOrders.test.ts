import { expect, it, vi } from "vitest";

import { getAgencyOrders } from "./getAgencyOrders";
import { getCrmOrdersByClientId } from "./getCrmOrdersByClientId";

vi.mock("server-only", () => ({}));
vi.mock("@/entities/user/server", () => ({
  getAgentsByAgency: async () =>
    Array.from({ length: 7 }, (_, index) => ({
      _id: `agent-${index}`,
      companyName: `Company ${index}`,
      crmId: index + 1,
    })),
}));
vi.mock("./getCrmOrdersByClientId", () => ({ getCrmOrdersByClientId: vi.fn() }));

it("limits seven agents to three concurrent requests and preserves agent group order", async () => {
  let active = 0;
  let peak = 0;
  vi.mocked(getCrmOrdersByClientId).mockImplementation(async (crmId) => {
    active++;
    peak = Math.max(peak, active);
    await new Promise<void>((resolve) => setTimeout(resolve, (8 - Number(crmId)) * 10));
    active--;
    return [{ id: crmId }];
  });
  const result = await getAgencyOrders("fixture-agency");
  expect(peak).toBe(3);
  expect(result.orders.map((order) => order.agent?.id)).toEqual(
    Array.from({ length: 7 }, (_, index) => `agent-${index}`),
  );
  expect(result.orders.map((order) => order.id)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(result.skippedAgents).toEqual([]);
});
