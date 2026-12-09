// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

import type { TourShortInfo } from "@/entities/tour";

import Tours from "./Tours";

const navigation = vi.hoisted(() => ({ search: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => "/tours",
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("./ToursList", () => ({
  default: ({ tours }: { tours: TourShortInfo[] }) => (
    <ol>
      {tours.map((tour) => (
        <li key={tour._id} data-testid="tour">
          {tour.title}
        </li>
      ))}
    </ol>
  ),
}));

const categories = [
  { _id: "sea", title: "Море" },
  { _id: "mountains", title: "Гори" },
  { _id: "cities", title: "Міста" },
];

const tours = [
  { _id: "t1", title: "Тур біля моря", categories: [{ _ref: "sea", _key: "k1" }] },
  { _id: "t2", title: "Тур без категорії" },
] as TourShortInfo[];

afterEach(() => {
  cleanup();
  navigation.search = "";
});

it("shows only the categories that have tours on the page", () => {
  render(<Tours categories={categories} tours={tours} />);

  const tabs = screen.getAllByRole("button").map((button) => button.textContent);
  expect(tabs).toEqual(["Всі тури", "Море"]);
});

it("opens all tours when the link names a category without tours", () => {
  navigation.search = "category=Гори";
  render(<Tours categories={categories} tours={tours} />);

  expect(screen.getAllByTestId("tour")).toHaveLength(2);
});
