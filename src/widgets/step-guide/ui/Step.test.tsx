// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { ctaFallback, newHorizonsFallback } from "../model/content";
import Step from "./Step";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string | { src: string }; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- тест подменяет next/image обычным img
    <img src={typeof src === "string" ? src : src.src} alt={alt} />
  ),
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("./AnimatedArrowTop", () => ({ default: () => null }));
afterEach(cleanup);

const photo = {
  asset: {
    url: "https://cdn.sanity.io/images/p/d/horizons-100x50.webp",
    metadata: { dimensions: { width: 100, height: 50 } },
  },
};
// The STEP logo stays in the code and is the first "background" image of the section.
const horizonsPhoto = () => screen.getAllByAltText("background")[1]?.getAttribute("src");

it("shows the STEP texts and photo from Sanity", () => {
  render(
    <Step
      content={{
        cta: { title: "Заклик" },
        newHorizons: { title: "Горизонти", text: "Текст", image: photo },
      }}
    />,
  );
  for (const text of ["Заклик", "Горизонти", "Текст", "S.T.E.P"]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(horizonsPhoto()).toBe(photo.asset.url);
});

it("shows the page's own texts and photo without the document", () => {
  render(<Step content={null} />);
  for (const text of [ctaFallback.title, newHorizonsFallback.title, newHorizonsFallback.text]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(horizonsPhoto()).toContain("newHorizons");
});
