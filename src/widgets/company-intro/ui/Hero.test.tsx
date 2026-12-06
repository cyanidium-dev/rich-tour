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
vi.mock("./AnimatedArrowDesk", () => ({ default: () => null }));
vi.mock("./AnimatedArrowMob", () => ({ default: () => null }));
afterEach(cleanup);

const photo = {
  asset: {
    url: "https://cdn.sanity.io/images/p/d/hero-100x50.webp",
    metadata: { dimensions: { width: 100, height: 50 } },
  },
};

it("shows the hero texts and photo from Sanity", () => {
  render(<Hero content={{ title: "Заголовок", text: "Текст", image: photo }} />);
  expect(screen.getByText("Заголовок")).toBeTruthy();
  expect(screen.getByText("Текст")).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toBe(photo.asset.url);
});

it("shows the page's own texts and photo without the document", () => {
  render(<Hero content={undefined} />);
  expect(screen.getByText(heroFallback.title)).toBeTruthy();
  expect(screen.getByText(heroFallback.text)).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toContain("bgImage");
});

it("keeps the page's own text for a blank field and its photo for a missing asset", () => {
  render(<Hero content={{ title: "  ", text: "Текст", image: { asset: null } }} />);
  expect(screen.getByText(heroFallback.title)).toBeTruthy();
  expect(screen.getByText("Текст")).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toContain("bgImage");
});
