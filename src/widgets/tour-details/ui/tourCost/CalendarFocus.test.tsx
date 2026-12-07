// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import type { CalendarDay, DayPicker } from "react-day-picker";
import { afterEach, expect, it, vi } from "vitest";

import type { Tour } from "@/entities/tour";

import Calendar from "./Calendar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/tours/fixture",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/entities/currency", () => ({
  useCurrency: () => ({ selected: "EUR", convert: (amount: number) => amount }),
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("react-day-picker", async (importOriginal) => {
  const actual = await importOriginal<{ CalendarDay: typeof CalendarDay }>();
  const day = new actual.CalendarDay(new Date(2027, 5, 4), new Date(2027, 5, 1));
  return {
    ...actual,
    DayPicker: function CalendarWithStableCell({
      components,
      onMonthChange,
    }: Parameters<typeof DayPicker>[0]) {
      const Cell = components?.DayButton;
      return (
        <>
          {Cell && <Cell day={day} modifiers={{}} aria-label="Departure" />}
          <button onClick={() => onMonthChange?.(new Date(2027, 6, 1))}>Next month</button>
        </>
      );
    },
  };
});

afterEach(cleanup);

const tour: Tour = {
  id: "fixture",
  crmNumber: "100",
  slug: "fixture",
  title: "Fixture tour",
  description: "",
  duration: 7,
  earlyBooking: false,
  heroImages: {},
  costImages: {},
  benefits: { list: [] },
  program: { url: "", list: [] },
  points: [],
  includedInCost: [],
  notIncludedInCost: [],
  inspiration: [],
  selectedDepartureId: "departure",
  tourDepartures: {
    "2027-06": [{ day: 4, price: 100, status: [], crmNumber: "100", departureId: "departure" }],
  },
};

it("keeps details closed when a date cell is reused and focused after month navigation", () => {
  render(
    <Calendar
      tour={tour}
      isLogin={false}
      preview
      companyName={undefined}
      email={undefined}
      phone={undefined}
    />,
  );
  const date = screen.getByRole("button", { name: /departure/i });
  fireEvent.mouseEnter(date);
  expect(screen.getByRole("tooltip")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(screen.getByRole("button", { name: /departure/i })).toBe(date);

  fireEvent.focus(date);
  expect(screen.queryByRole("tooltip")).toBeNull();
});
