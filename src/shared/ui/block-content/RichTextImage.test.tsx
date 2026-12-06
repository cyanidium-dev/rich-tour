import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import type { PortableTextBlock } from "@/shared/lib";

import BlockContent from "./BlockContent";
import RichTextImage, { richTextImageSource } from "./RichTextImage";

const url = "https://cdn.sanity.io/images/project/production/image-fixture-1000x500.jpg";
const image = (fields: Record<string, unknown> = {}): PortableTextBlock => ({
  _type: "image",
  _key: "image",
  asset: { url, metadata: { dimensions: { width: 1000, height: 500 } } },
  ...fields,
});

function imageTag(html: string) {
  const tag = /<img\b[^>]*>/.exec(html)?.[0];
  if (!tag) throw new Error("No image");
  const attribute = (name: string) =>
    new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1]?.replaceAll("&amp;", "&");
  const optimized = new URL(attribute("src") ?? "", "http://localhost");
  return {
    alt: attribute("alt"),
    width: attribute("width"),
    height: attribute("height"),
    sizes: attribute("sizes"),
    loading: attribute("loading"),
    source: optimized.searchParams.get("url"),
  };
}

afterEach(() => vi.restoreAllMocks());

it("applies the Studio crop as a CDN rect and keeps the alt text", () => {
  const html = renderToStaticMarkup(
    <RichTextImage
      value={image({
        alt: "  Озеро біля готелю ",
        crop: { left: 0.1, top: 0.2, right: 0.3, bottom: 0 },
      })}
      sizes="100vw"
    />,
  );
  expect(imageTag(html)).toEqual({
    alt: "Озеро біля готелю",
    width: "600",
    height: "400",
    sizes: "100vw",
    loading: "lazy",
    source: `${url}?rect=100%2C100%2C600%2C400`,
  });
});

it.each([undefined, null, "", "   "])("uses an empty alt instead of a file name: %j", (alt) => {
  const html = renderToStaticMarkup(<RichTextImage value={image({ alt })} sizes="100vw" />);
  expect(imageTag(html)).toMatchObject({ alt: "", width: "1000", height: "500", source: url });
});

it("keeps the whole image for a missing, zero or unusable crop", () => {
  for (const crop of [
    null,
    { left: 0, top: 0, right: 0, bottom: 0 },
    { left: 0.6, top: 0, right: 0.6, bottom: 0 },
  ]) {
    const source = richTextImageSource(image({ crop }));
    expect(source?.width).toBe(1000);
    expect(source?.height).toBe(500);
  }
  expect(richTextImageSource(image({ crop: { left: 0, top: 0, right: 0, bottom: 0 } }))?.src).toBe(
    `${url}?rect=0%2C0%2C1000%2C500`,
  );
  expect(richTextImageSource(image({ crop: null }))?.src).toBe(url);
});

it.each([
  { _type: "image", _key: "empty" },
  { _type: "image", _key: "no-url", asset: { metadata: { dimensions: { width: 1, height: 1 } } } },
  { _type: "image", _key: "no-size", asset: { url } },
])("renders nothing and warns about nothing for an image block without a file", (block) => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  for (const programListStyle of [false, true])
    expect(
      renderToStaticMarkup(<BlockContent value={[block]} programListStyle={programListStyle} />),
    ).toBe("");
  expect(warn).not.toHaveBeenCalled();
});

it("renders an image inside program and excursion text", () => {
  for (const programListStyle of [false, true]) {
    const html = renderToStaticMarkup(
      <BlockContent value={[image({ alt: "Фото" })]} programListStyle={programListStyle} />,
    );
    expect(imageTag(html)).toMatchObject({
      alt: "Фото",
      source: url,
      sizes: "(max-width: 1279px) 100vw, 1120px",
    });
  }
});

it.each([
  ["a blank URL", " "],
  ["a URL that does not parse", "cdn.sanity.io/images/a.jpg"],
  ["another host", "https://image.example.invalid/a-1000x500.jpg"],
  ["plain HTTP", "http://cdn.sanity.io/images/project/production/image-fixture-1000x500.jpg"],
  ["credentials in the address", "https://fixture:fixture@cdn.sanity.io/images/a-1000x500.jpg"],
])("skips an image block with %s, which next/image would refuse", (_, address) => {
  const block = image({
    asset: { url: address, metadata: { dimensions: { width: 1000, height: 500 } } },
  });
  expect(richTextImageSource(block)).toBeUndefined();
  expect(renderToStaticMarkup(<RichTextImage value={block} sizes="100vw" />)).toBe("");
});

it("trims the Sanity CDN URL", () => {
  const block = image({
    asset: { url: ` ${url} `, metadata: { dimensions: { width: 1000, height: 500 } } },
  });
  expect(richTextImageSource(block)?.src).toBe(url);
});

// Next's image optimizer refuses a source URL longer than 3072 characters.
const longUrl = (length: number) => `${url}?v=${"a".repeat(length - url.length - 3)}`;

it("keeps a Sanity CDN URL of the longest length next/image accepts", () => {
  const block = image({
    asset: { url: longUrl(3072), metadata: { dimensions: { width: 1000, height: 500 } } },
  });
  expect(richTextImageSource(block)?.src).toHaveLength(3072);
});

it("skips an image whose URL the crop makes longer than next/image accepts", () => {
  const block = image({
    asset: { url: longUrl(3072), metadata: { dimensions: { width: 1000, height: 500 } } },
    crop: { left: 0.1, top: 0.2, right: 0.3, bottom: 0 },
  });
  expect(richTextImageSource(block)).toBeUndefined();
  expect(renderToStaticMarkup(<RichTextImage value={block} sizes="100vw" />)).toBe("");
});
