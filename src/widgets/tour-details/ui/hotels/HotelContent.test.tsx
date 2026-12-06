import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import type { TourHotel } from "@/entities/tour";

import HotelContent from "./HotelContent";

it("keeps hotel paragraphs and list markup", () => {
  const value: TourHotel["fullDescription"] = [
    {
      _type: "block",
      _key: "p",
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", text: "Hotel", marks: [] }],
    },
    {
      _type: "block",
      _key: "li",
      listItem: "bullet",
      level: 1,
      markDefs: [],
      children: [{ _type: "span", text: "Bullet", marks: [] }],
    },
  ];
  const html = renderToStaticMarkup(<HotelContent value={value} imageSizes="100vw" />);
  expect(html).toContain('class="mb-4 text-base font-normal"');
  expect(html).toContain("<li>Bullet</li>");
});

it("shows an image from the hotel description and skips one without a file", () => {
  const url = "https://cdn.sanity.io/images/project/production/image-hotel-800x600.jpg";
  const html = renderToStaticMarkup(
    <HotelContent
      value={[
        {
          _type: "image",
          _key: "photo",
          alt: "Басейн",
          asset: { url, metadata: { dimensions: { width: 800, height: 600 } } },
        },
        { _type: "image", _key: "empty" },
      ]}
      imageSizes="(max-width: 767px) 100vw, 300px"
    />,
  );
  expect(html.match(/<img /g)).toHaveLength(1);
  expect(html).toContain('alt="Басейн"');
  // The column width comes from the caller: Hotels.test.tsx and HotelModalContent.test.tsx.
  expect(html).toContain('sizes="(max-width: 767px) 100vw, 300px"');
  expect(html).toContain(encodeURIComponent(url));
});
