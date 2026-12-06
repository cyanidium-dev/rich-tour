import type { StaticImageData } from "next/image";

import { sanityCdnUrl } from "../sanity-image/cdnUrl";

/** A page photo as projected from Sanity: `image { asset->{ url, metadata { dimensions } } }`. */
export type PageImageSource =
  | {
      asset?: {
        url?: string | null | undefined;
        metadata?: {
          dimensions?: {
            width?: number | null | undefined;
            height?: number | null | undefined;
          } | null;
        } | null;
      } | null;
    }
  | null
  | undefined;

/** The text from Sanity, or the page's own text when the field is missing or blank. */
export function pageText(value: string | null | undefined, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function isSize(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * The photo from Sanity in the shape of a static import, so `next/image` gets the same props, or
 * the page's own photo when the asset, its CDN address or its size is missing.
 */
export function pageImage(value: PageImageSource, fallback: StaticImageData): StaticImageData {
  const asset = value?.asset;
  // next.config.ts allows remote images only over HTTPS from the Sanity CDN; others would fail.
  const url = sanityCdnUrl(asset?.url);
  const width = asset?.metadata?.dimensions?.width;
  const height = asset?.metadata?.dimensions?.height;
  if (!url || !isSize(width) || !isSize(height)) return fallback;
  return { src: url.toString(), width, height };
}
