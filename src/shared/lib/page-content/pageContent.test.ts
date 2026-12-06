import { expect, it } from "vitest";

import { pageImage, pageText } from "./pageContent";

const fallback = { src: "/_next/static/media/local.webp", width: 10, height: 20 };
const asset = (url: unknown, width: unknown = 1200, height: unknown = 800) =>
  ({ asset: { url, metadata: { dimensions: { width, height } } } }) as never;

it("uses the Sanity text and keeps its spaces", () => {
  expect(pageText(" Текст з Sanity ", "Запасний")).toBe(" Текст з Sanity ");
});

it.each([null, undefined, "", "   \n\t"])("falls back when the text is %j", (value) => {
  expect(pageText(value, "Запасний")).toBe("Запасний");
});

it.each([42, true, ["Текст"], { text: "Текст" }])(
  "falls back when the text is not a string: %j",
  (value) => {
    expect(pageText(value, "Запасний")).toBe("Запасний");
  },
);

it("turns a Sanity CDN photo into static image data with its size", () => {
  expect(pageImage(asset(" https://cdn.sanity.io/images/p/d/a-1200x800.webp "), fallback)).toEqual({
    src: "https://cdn.sanity.io/images/p/d/a-1200x800.webp",
    width: 1200,
    height: 800,
  });
});

it.each([
  ["no photo", null],
  ["no asset", { asset: null }],
  ["no URL", asset(null)],
  ["a number for the URL", asset(17)],
  ["an object for the URL", asset({ href: "https://cdn.sanity.io/a.webp" })],
  ["another host", asset("https://example.com/a.webp")],
  ["plain HTTP", asset("http://cdn.sanity.io/images/a.webp")],
  ["credentials", asset("https://user:pass@cdn.sanity.io/images/a.webp")],
  ["no dimensions", { asset: { url: "https://cdn.sanity.io/a.webp", metadata: null } }],
  ["zero width", asset("https://cdn.sanity.io/a.webp", 0)],
  ["negative height", asset("https://cdn.sanity.io/a.webp", 10, -1)],
  ["infinite width", asset("https://cdn.sanity.io/a.webp", Infinity)],
  ["text width", asset("https://cdn.sanity.io/a.webp", "1200")],
])("keeps the page's own photo with %s", (_, value) => {
  expect(pageImage(value as never, fallback)).toBe(fallback);
});
