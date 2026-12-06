// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { getReviews } from "@/entities/review/server";

import { reviewsFallback } from "../model/content";
import Reviews from "./Reviews";

vi.mock("server-only", () => ({}));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/entities/review/server", () => ({ getReviews: vi.fn() }));
vi.mock("@/widgets/review-highlights/ui/ReviewsListDesk", () => ({ default: () => null }));
vi.mock("@/widgets/review-highlights/ui/ReviewsSwiperMob", () => ({ default: () => null }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("shows the reviews intro from Sanity", async () => {
  vi.mocked(getReviews).mockResolvedValue([]);
  render(await Reviews({ text: "Вступ з Sanity" }));
  expect(screen.getByText("Вступ з Sanity")).toBeTruthy();
});

it.each([undefined, null, ""])("shows the page's own reviews intro for %j", async (text) => {
  vi.mocked(getReviews).mockResolvedValue([]);
  render(await Reviews({ text }));
  expect(screen.getByText(reviewsFallback.text)).toBeTruthy();
});
