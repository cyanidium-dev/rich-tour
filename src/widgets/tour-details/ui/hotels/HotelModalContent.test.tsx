import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import HotelModalContent from "./HotelModalContent";

const hotel = {
  title: "Hotel Dolores",
  stars: 3,
  description: [],
};

it("shows one image without gallery controls when the hotel has one photo", () => {
  const html = renderToStaticMarkup(<HotelModalContent {...hotel} gallery={["/one.jpg"]} />);

  expect(html).toContain("Hotel Dolores — фото 1");
  expect(html).not.toContain("Попереднє фото готелю");
  expect(html).not.toContain("Наступне фото готелю");
});

it("shows both gallery controls when the hotel has multiple photos", () => {
  const html = renderToStaticMarkup(
    <HotelModalContent {...hotel} gallery={["/one.jpg", "/two.jpg"]} />,
  );

  expect(html).toContain("Попереднє фото готелю");
  expect(html).toContain("Наступне фото готелю");
});

it("omits the star suffix when the rating is missing", () => {
  const html = renderToStaticMarkup(
    <HotelModalContent title="Hotel Dolores" description={[]} gallery={["/one.jpg"]} />,
  );

  expect(html).toContain("HOTEL DOLORES</h3>");
  expect(html).not.toContain("undefined*");
});

it("sizes a description image by the text column of the hotel window", () => {
  const html = renderToStaticMarkup(
    <HotelModalContent
      title="Hotel Dolores"
      gallery={["/one.jpg"]}
      description={[
        {
          _type: "image",
          _key: "photo",
          asset: {
            url: "https://cdn.sanity.io/images/project/production/image-hotel-800x600.jpg",
            metadata: { dimensions: { width: 800, height: 600 } },
          },
        },
      ]}
    />,
  );
  expect(html).toContain('sizes="(max-width: 1023px) 100vw, 493px"');
});
