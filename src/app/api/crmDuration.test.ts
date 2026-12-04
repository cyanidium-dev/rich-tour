import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/features/booking/server", () => ({ handleBooking: vi.fn() }));
vi.mock("@/entities/session/server", () => ({ getAuthUser: vi.fn() }));
vi.mock("@/entities/order/server", () => ({
  getCrmOrdersByClientId: vi.fn(),
  getAgencyOrders: vi.fn(),
}));
vi.mock("@/features/agent-crm-sync/server", () => ({
  findAgentsReadyForSync: vi.fn(),
  syncAgentToCrm: vi.fn(),
}));

it.each([
  ["booking", () => import("./booking/route"), 200],
  ["agent orders", () => import("./agent/tours/route"), 300],
  ["agency orders", () => import("./agency/tours/route"), 300],
  ["cron", () => import("./cron/crm-sync/route"), 300],
  ["webhook", () => import("./webhooks/sanity/agency/route"), 300],
] as const)("exports the CRM duration limit for %s", async (_name, load, seconds) => {
  expect((await load()).maxDuration).toBe(seconds);
});
