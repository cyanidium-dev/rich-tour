// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import ContactsInfo from "./ContactsInfo";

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
vi.mock("./Address", () => ({ default: () => null }));
vi.mock("./Phones", () => ({ default: () => null }));
vi.mock("./Email", () => ({ default: () => null }));
vi.mock("./SocialList", () => ({ default: () => null }));
afterEach(cleanup);

const photo = (name: string) => ({
  asset: {
    url: `https://cdn.sanity.io/images/p/d/${name}-100x50.webp`,
    metadata: { dimensions: { width: 100, height: 50 } },
  },
});

it("shows the contacts photos from Sanity in their places", () => {
  render(
    <ContactsInfo
      contacts={null}
      gallery={{ first: photo("first"), second: photo("second"), third: photo("third") }}
    />,
  );
  expect(screen.getByAltText("mountain road").getAttribute("src")).toBe(photo("first").asset.url);
  expect(screen.getByAltText("european town").getAttribute("src")).toBe(photo("second").asset.url);
  expect(screen.getByAltText("mountains").getAttribute("src")).toBe(photo("third").asset.url);
});

it("shows the page's own photos without the document", () => {
  render(<ContactsInfo contacts={null} />);
  expect(screen.getByAltText("mountain road").getAttribute("src")).toContain("imageOne");
  expect(screen.getByAltText("european town").getAttribute("src")).toContain("imageTwo");
  expect(screen.getByAltText("mountains").getAttribute("src")).toContain("imageThree");
});
