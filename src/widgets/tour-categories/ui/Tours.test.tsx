// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { getMainTourCategories } from "@/entities/tour/server";

import { toursFallback } from "../model/content";
import Tours from "./Tours";

vi.mock("server-only", () => ({}));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/entities/tour/server", () => ({ getMainTourCategories: vi.fn() }));
vi.mock("./AnimatedArrowDesk", () => ({ default: () => null }));
vi.mock("./AnimatedArrowMob", () => ({ default: () => null }));
vi.mock("./ToursListMob", () => ({ default: () => null }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

const category = { title: "Категорія", image: null };

it("shows the tours intro from Sanity", async () => {
  vi.mocked(getMainTourCategories).mockResolvedValue([category] as never);
  render(await Tours({ text: "Вступ з Sanity" }));
  expect(screen.getByText("Вступ з Sanity")).toBeTruthy();
});

it.each([undefined, null, "\n"])("shows the page's own tours intro for %j", async (text) => {
  vi.mocked(getMainTourCategories).mockResolvedValue([category] as never);
  render(await Tours({ text }));
  expect(screen.getByText(toursFallback.text)).toBeTruthy();
});

it("hides the block when the categories fail", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getMainTourCategories).mockRejectedValue(new Error("Sanity is down"));
  expect(await Tours({ text: "Вступ" })).toBeNull();
  expect(log).toHaveBeenCalledOnce();
});
