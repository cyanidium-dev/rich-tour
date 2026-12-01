// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { AccountMenuProps } from "../../model/types";
import MenuContent from "./MenuContent";

const navigation = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.query),
}));
vi.mock("./SettingsContent", () => ({
  default: ({ user }: { user: { _id: string } }) => <p>agent-settings:{user._id}</p>,
}));
vi.mock("../agency/AgencySettingsContent", () => ({
  default: ({ user }: { user: { _id: string } }) => <p>agency-settings:{user._id}</p>,
}));
vi.mock("./ChangePasswordContent", () => ({ default: () => <p>change-password</p> }));

afterEach(cleanup);
const agent = {
  _id: "agent-fixture",
  email: "agent@example.com",
  companyName: "Example",
  legalCompanyName: "",
  phone: "",
  edrpou: "",
  city: "",
  site: undefined,
  taxForm: "",
} as const;
const agency = {
  _id: "agency-fixture",
  legalAgencyName: "Example",
  marketingAgencyName: undefined,
  login: "example",
  agencyEdrpou: undefined,
  agencyCity: undefined,
  agencyLegalAddress: undefined,
  agencyEmail: "agency@example.com",
  agencyPhone: "",
  mainOfficeEmail: "office@example.com",
} as const;
function props(variant: "agent" | "agency"): AccountMenuProps {
  const blocks = { activeOrders: <p>active-block</p>, archivedOrders: <p>archive-block</p> };
  return variant === "agency" ? { ...blocks, variant, user: agency } : { ...blocks, user: agent };
}

it.each(["agent", "agency"] as const)(
  "shows the supplied order blocks and defaults for %s",
  (variant) => {
    const value = props(variant);
    navigation.query = "menu=orders";
    const { rerender } = render(<MenuContent {...value} />);
    expect(screen.getByText("active-block")).toBeTruthy();
    expect(screen.queryByText("archive-block")).toBeNull();
    navigation.query = "menu=archive";
    rerender(<MenuContent {...value} />);
    expect(screen.getByText("archive-block")).toBeTruthy();
    expect(screen.queryByText("active-block")).toBeNull();
    for (const query of ["", "menu="]) {
      navigation.query = query;
      rerender(<MenuContent {...value} />);
      expect(screen.getByText("active-block")).toBeTruthy();
      expect(screen.queryByText("archive-block")).toBeNull();
    }
  },
);

it.each(["agent", "agency"] as const)("keeps the profile settings for %s", (variant) => {
  navigation.query = "menu=settings";
  render(<MenuContent {...props(variant)} />);
  expect(screen.getByText(variant + "-settings:" + variant + "-fixture")).toBeTruthy();
  expect(screen.queryByText("active-block")).toBeNull();
  expect(screen.queryByText("archive-block")).toBeNull();
});

it("keeps password, sign-out and unknown selections separate from the order blocks", () => {
  navigation.query = "menu=change-password";
  const value = props("agent"),
    { rerender, container } = render(<MenuContent {...value} />);
  expect(screen.getByText("change-password")).toBeTruthy();
  for (const query of ["menu=sign-out", "menu=unknown"]) {
    navigation.query = query;
    rerender(<MenuContent {...value} />);
    expect(container.innerHTML).toBe("");
  }
});
