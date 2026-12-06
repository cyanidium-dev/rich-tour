// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { missionFallback } from "../model/content";
import Mission from "./Mission";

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

const photo = (name: string) => ({
  asset: {
    url: `https://cdn.sanity.io/images/p/d/${name}-100x50.webp`,
    metadata: { dimensions: { width: 100, height: 50 } },
  },
});

it("shows the mission texts and photos from Sanity", () => {
  render(
    <Mission
      content={{
        title: "Заголовок",
        text: "Підзаголовок",
        first: { text: "Перший", image: photo("first") },
        second: { text: "Другий", image: photo("second") },
      }}
    />,
  );
  for (const text of ["Заголовок", "Підзаголовок", "Перший", "Другий"]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.getByAltText("sea").getAttribute("src")).toBe(photo("first").asset.url);
  expect(screen.getByAltText("airplane").getAttribute("src")).toBe(photo("second").asset.url);
});

it("shows the page's own texts and photos without the document", () => {
  render(<Mission content={undefined} />);
  for (const text of [
    missionFallback.title,
    missionFallback.text,
    missionFallback.first.text,
    missionFallback.second.text,
  ]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.getByAltText("sea").getAttribute("src")).toContain("sea");
  expect(screen.getByAltText("airplane").getAttribute("src")).toContain("airplane");
});
