// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type * as SharedUiModule from "@/shared/ui";

import { offersFallback } from "../model/content";
import Offers from "./Offers";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string | { src: string }; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- тест подменяет next/image обычным img
    <img src={typeof src === "string" ? src : src.src} alt={alt} />
  ),
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/shared/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedUiModule>()),
  AnimatedListItem: ({ children }: React.PropsWithChildren) => <li>{children}</li>,
}));
afterEach(cleanup);

const photo = (name: string) => ({
  asset: {
    url: `https://cdn.sanity.io/images/p/d/${name}-100x50.webp`,
    metadata: { dimensions: { width: 100, height: 50 } },
  },
});
const offer = (name: string) => ({
  title: `Пропозиція ${name}`,
  image: photo(`${name}-desk`),
  imageMobile: photo(`${name}-mob`),
});
const sources = () =>
  screen.getAllByAltText("background").map((image) => image.getAttribute("src") ?? "");

it("shows the offers from Sanity in their places on desktop and mobile", () => {
  render(
    <Offers
      content={{
        title: "Заголовок",
        first: offer("first"),
        second: offer("second"),
        third: offer("third"),
        fourth: offer("fourth"),
      }}
    />,
  );
  expect(screen.getByText("Заголовок")).toBeTruthy();
  for (const name of ["first", "second", "third", "fourth"]) {
    expect(screen.getAllByText(`Пропозиція ${name}`)).toHaveLength(2);
  }
  expect(sources()).toEqual([
    photo("first-mob").asset.url,
    photo("second-mob").asset.url,
    photo("third-mob").asset.url,
    photo("fourth-mob").asset.url,
    photo("first-desk").asset.url,
    photo("second-desk").asset.url,
    photo("fourth-desk").asset.url,
    photo("third-desk").asset.url,
  ]);
});

it("shows the page's own offers without the document", () => {
  render(<Offers content={undefined} />);
  expect(screen.getByText(offersFallback.title)).toBeTruthy();
  for (const place of ["first", "second", "third", "fourth"] as const) {
    expect(screen.getAllByText(offersFallback[place].title)).toHaveLength(2);
  }
  expect(sources().map((src) => src.replace(/^.*\/|\.webp.*$/g, ""))).toEqual([
    "imageOneMob",
    "imageTwoMob",
    "imageThreeMob",
    "imageFourMob",
    "imageOneDesk",
    "imageTwoDesk",
    "imageFourDesk",
    "imageThreeDesk",
  ]);
});

it("keeps the page's own photo for one missing mobile photo", () => {
  render(
    <Offers
      content={{
        title: "Заголовок",
        first: { ...offer("first"), imageMobile: { asset: null } },
        second: offer("second"),
        third: offer("third"),
        fourth: offer("fourth"),
      }}
    />,
  );
  expect(sources()[0]).toContain("imageOneMob");
  expect(sources()[4]).toBe(photo("first-desk").asset.url);
});
