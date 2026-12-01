// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

import type { AgentProfile } from "@/entities/user";

import DashboardPage from "./page";

const profile: AgentProfile = {
  _id: "agent-fixture",
  email: "agent@example.com",
  companyName: "Example",
  legalCompanyName: "",
  phone: "",
  edrpou: "",
  city: "",
  site: undefined,
  taxForm: "",
};
vi.mock("@/entities/session/server", () => ({ getAuthAgentProfile: async () => profile }));
vi.mock("@/widgets/account-overview/server", () => ({ AgentOverview: () => null }));
vi.mock("@/widgets/account-menu", () => ({
  AccountMenu: ({
    user,
    variant = "agent",
    activeOrders,
    archivedOrders,
  }: {
    user: { _id: string };
    variant?: "agent" | "agency";
    activeOrders: ReactNode;
    archivedOrders: ReactNode;
  }) => (
    <section data-testid="account-menu" data-user={user._id} data-variant={variant}>
      {activeOrders}
      {archivedOrders}
    </section>
  ),
}));
vi.mock("@/widgets/orders-workspace", () => ({
  OrdersWorkspace: ({
    mode,
    variant,
    apiUrl,
  }: {
    mode: string;
    variant: string;
    apiUrl: string;
  }) => <span data-testid="order-slot" data-mode={mode} data-variant={variant} data-api={apiUrl} />,
}));
afterEach(cleanup);

it("composes both agent order blocks with the original mode, variant and API URL", async () => {
  render(await DashboardPage());
  expect(screen.getByTestId("account-menu").getAttribute("data-user")).toBe("agent-fixture");
  expect(screen.getByTestId("account-menu").getAttribute("data-variant")).toBe("agent");
  expect(
    screen
      .getAllByTestId("order-slot")
      .map((node) => [
        node.getAttribute("data-mode"),
        node.getAttribute("data-variant"),
        node.getAttribute("data-api"),
      ]),
  ).toEqual([
    ["active", "agent", "/api/agent/tours"],
    ["archive", "agent", "/api/agent/tours"],
  ]);
});
