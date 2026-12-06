// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { corporateServiceFallback } from "../model/content";
import CorporateService from "./CorporateService";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string | { src: string }; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- тест подменяет next/image обычным img
    <img src={typeof src === "string" ? src : src.src} alt={alt} />
  ),
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("./AnimatedArrow", () => ({ default: () => null }));
afterEach(cleanup);

const photo = {
  asset: {
    url: "https://cdn.sanity.io/images/p/d/corporate-100x50.webp",
    metadata: { dimensions: { width: 100, height: 50 } },
  },
};

it("shows the corporate service texts and photo from Sanity", () => {
  render(
    <CorporateService
      content={{ subtitle: "Підзаголовок", title: "Заголовок", text: "Текст", image: photo }}
    />,
  );
  for (const text of ["Підзаголовок", "Заголовок", "Текст", "Переглянути"]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.getByAltText("background").getAttribute("src")).toBe(photo.asset.url);
});

it("shows the page's own texts and photo without the document", () => {
  render(<CorporateService content={undefined} />);
  const { subtitle, title, text } = corporateServiceFallback;
  for (const value of [subtitle, title, text]) expect(screen.getByText(value)).toBeTruthy();
  expect(screen.getByAltText("background").getAttribute("src")).toContain("corporateBg");
});
