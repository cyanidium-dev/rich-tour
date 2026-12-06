import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Hotels from "./Hotels";

vi.mock("@/entities/currency", () => ({
  useCurrency: () => ({ convert: (price: number) => price, selected: "USD" }),
}));
// The window has its own text column; this test is about the page.
vi.mock("./HotelModal", () => ({ default: () => null }));

it("sizes a short description image by the hotel text column of the page", () => {
  const url = "https://cdn.sanity.io/images/project/production/image-hotel-800x600.jpg";
  const html = renderToStaticMarkup(
    <Hotels
      title="Hotel Dolores"
      price={500}
      gallery={["/one.jpg"]}
      fullDescription={[]}
      shortDescription={[
        {
          _type: "image",
          _key: "photo",
          alt: "Басейн",
          asset: { url, metadata: { dimensions: { width: 800, height: 600 } } },
        },
      ]}
    />,
  );
  const image = /<img alt="Басейн"[^>]*>/.exec(html)?.[0];
  expect(image).toContain('sizes="(max-width: 1023px) 100vw, 548px"');
});
