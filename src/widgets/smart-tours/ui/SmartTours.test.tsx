// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { getSmartTours } from "@/entities/tour/server";

import { smartToursFallback } from "../model/content";
import SmartTours from "./SmartTours";

vi.mock("server-only", () => ({}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string | { src: string }; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- тест подменяет next/image обычным img
    <img src={typeof src === "string" ? src : src.src} alt={alt} />
  ),
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/entities/tour/server", () => ({ getSmartTours: vi.fn() }));
vi.mock("./AnimatedArrow", () => ({ default: () => null }));
vi.mock("./SmartToursSwiper", () => ({ default: () => null }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const photo = {
  asset: {
    url: "https://cdn.sanity.io/images/p/d/smart-100x50.webp",
    metadata: { dimensions: { width: 100, height: 50 } },
  },
};

it("shows the SMART texts and photo from Sanity", async () => {
  vi.mocked(getSmartTours).mockResolvedValue([{}] as never);
  render(await SmartTours({ content: { title: "SMART", text: "Опис", image: photo } }));
  expect(screen.getByText("SMART")).toBeTruthy();
  expect(screen.getByText("Опис")).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toBe(photo.asset.url);
});

it("shows the page's own texts and photo without the document", async () => {
  vi.mocked(getSmartTours).mockResolvedValue([{}] as never);
  render(await SmartTours({ content: undefined }));
  expect(screen.getByText(smartToursFallback.title)).toBeTruthy();
  expect(screen.getByText(smartToursFallback.text)).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toContain("smartBg");
});

it("still hides the block without SMART tours", async () => {
  vi.mocked(getSmartTours).mockResolvedValue([]);
  expect(await SmartTours({ content: { title: "SMART", text: "Опис", image: photo } })).toBeNull();
});
