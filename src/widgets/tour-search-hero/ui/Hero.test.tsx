// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { heroFallback } from "../model/content";
import Hero from "./Hero";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string | { src: string }; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- тест подменяет next/image обычным img
    <img src={typeof src === "string" ? src : src.src} alt={alt} />
  ),
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/features/tour-search", () => ({ SearchForm: () => null }));
vi.mock("./AnimatedArrow", () => ({ default: () => null }));
afterEach(cleanup);

const photo = {
  asset: {
    url: "https://cdn.sanity.io/images/p/d/hero-100x50.webp",
    metadata: { dimensions: { width: 100, height: 50 } },
  },
};

it("shows the home hero texts and photo from Sanity", () => {
  render(<Hero countries={[]} content={{ title: "Заголовок", text: "Гасло", image: photo }} />);
  expect(screen.getByText("Заголовок")).toBeTruthy();
  expect(screen.getByText("Гасло")).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toBe(photo.asset.url);
});

it("shows the page's own texts and photo without the document", () => {
  render(<Hero countries={[]} content={undefined} />);
  expect(screen.getByText(heroFallback.title)).toBeTruthy();
  expect(screen.getByText(heroFallback.text)).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toContain("bgImage");
});
