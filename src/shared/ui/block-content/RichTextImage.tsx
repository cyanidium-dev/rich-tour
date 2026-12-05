import Image from "next/image";
import { z } from "zod";

import { cropRect, rectParameter } from "@/shared/lib";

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

export type RichTextImageSource = { src: string; width: number; height: number; alt: string };

/**
 * Applies the Studio crop to an image block. The hotspot only matters when an image is cut to other
 * proportions; here the whole cropped image is shown, so it does not change the result.
 */
export function richTextImageSource(value: unknown): RichTextImageSource | undefined {
  const parsed = richTextImageSchema.safeParse(value);
  if (!parsed.success) return undefined;
  const { alt, crop, asset } = parsed.data;
  const address = asset.url.trim();
  // next.config.ts allows remote images only over HTTPS from the Sanity CDN; others would fail.
  if (!URL.canParse(address)) return undefined;
  const url = new URL(address);
  if (url.protocol !== "https:" || url.hostname !== "cdn.sanity.io") return undefined;
  const { width, height } = asset.metadata.dimensions;
  const text = alt?.trim() ?? "";
  const rect = cropRect(width, height, crop);
  if (!rect) return { src: url.toString(), width, height, alt: text };
  url.searchParams.set("rect", rectParameter(rect));
  return { src: url.toString(), width: rect.width, height: rect.height, alt: text };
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
