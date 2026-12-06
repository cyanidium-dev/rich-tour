import Image from "next/image";
import { z } from "zod";

import { cropRect, rectParameter, sanityCdnUrl } from "@/shared/lib";

const cropSide = z.number().nullish();
const richTextImageSchema = z.object({
  alt: z.string().nullish(),
  crop: z.object({ left: cropSide, top: cropSide, right: cropSide, bottom: cropSide }).nullish(),
  asset: z.object({
    url: z.string().min(1),
    metadata: z.object({
      dimensions: z.object({ width: z.number().positive(), height: z.number().positive() }),
    }),
  }),
});

// Next's image optimizer refuses a source URL longer than this ("url" parameter is too long).
const MAX_IMAGE_URL_LENGTH = 3072;

export type RichTextImageSource = { src: string; width: number; height: number; alt: string };

/**
 * Applies the Studio crop to an image block. The hotspot only matters when an image is cut to other
 * proportions; here the whole cropped image is shown, so it does not change the result.
 */
export function richTextImageSource(value: unknown): RichTextImageSource | undefined {
  const parsed = richTextImageSchema.safeParse(value);
  if (!parsed.success) return undefined;
  const { alt, crop, asset } = parsed.data;
  // next.config.ts allows remote images only over HTTPS from the Sanity CDN; others would fail.
  const url = sanityCdnUrl(asset.url);
  if (!url) return undefined;
  const { width, height } = asset.metadata.dimensions;
  const rect = cropRect(width, height, crop);
  if (rect) url.searchParams.set("rect", rectParameter(rect));
  const src = url.toString();
  if (src.length > MAX_IMAGE_URL_LENGTH) return undefined;
  const text = alt?.trim() ?? "";
  return rect
    ? { src, width: rect.width, height: rect.height, alt: text }
    : { src, width, height, alt: text };
}

export default function RichTextImage({ value, sizes }: { value: unknown; sizes: string }) {
  const image = richTextImageSource(value);
  if (!image) return null;
  return (
    <Image
      src={image.src}
      width={image.width}
      height={image.height}
      alt={image.alt}
      sizes={sizes}
      className="mb-4 block h-auto w-full"
    />
  );
}
