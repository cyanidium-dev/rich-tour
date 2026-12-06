// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { benefitsFallback } from "../model/content";
import Benefits from "./Benefits";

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
vi.mock("./BenefitItem", () => ({
  default: ({ benefit }: { benefit: { value: string; description: string } }) => (
    <li>{`${benefit.value} ${benefit.description}`}</li>
  ),
}));
afterEach(cleanup);

const photo = (name: string) => ({
  asset: {
    url: `https://cdn.sanity.io/images/p/d/${name}-100x50.webp`,
    metadata: { dimensions: { width: 100, height: 50 } },
  },
});

it("shows the benefits texts, counters and photos from Sanity", () => {
  render(
    <Benefits
      content={{
        title: "Заголовок",
        text: "Текст",
        image: photo("first"),
        stats: [
          { value: "15+", label: "Років" },
          { value: "200", label: "Міст" },
          { value: "800+", label: "Турів" },
        ],
        card: { title: "Картка", text: "Текст картки", image: photo("card") },
        imageWide: photo("wide"),
      }}
    />,
  );
  for (const text of ["Заголовок", "Текст", "15+ Років", "200 Міст", "800+ Турів", "Картка"]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.getByText("Текст картки")).toBeTruthy();
  expect(screen.getByAltText("man with luggage").getAttribute("src")).toBe(
    photo("first").asset.url,
  );
  expect(screen.getByAltText("sea").getAttribute("src")).toBe(photo("card").asset.url);
  expect(screen.getByAltText("airplane").getAttribute("src")).toBe(photo("wide").asset.url);
});

it("shows the page's own texts, counters and photos without the document", () => {
  render(<Benefits content={undefined} />);
  for (const text of [
    benefitsFallback.title,
    benefitsFallback.text,
    benefitsFallback.card.title,
    benefitsFallback.card.text,
    "14+ Років в туризмі",
    "170+ Нових міст",
    "700+ Виконаних турів",
  ]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.getByAltText("man with luggage").getAttribute("src")).toContain("imageFirst");
  expect(screen.getByAltText("sea").getAttribute("src")).toContain("imageSecond");
  expect(screen.getByAltText("airplane").getAttribute("src")).toContain("imageThird");
});
