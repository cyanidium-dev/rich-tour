import type { StaticImageData } from "next/image";

import { sanityCdnUrl } from "../sanity-image/cdnUrl";

/**
 * A page photo as projected from Sanity: `image { asset->{ url, metadata { dimensions } } }`.
 * Sanity data is external, so the leaves are checked here rather than trusted to the generated types.
 */
export type PageImageSource =
  | {
      asset?: {
        url?: unknown;
        metadata?: {
          dimensions?: {
            width?: unknown;
            height?: unknown;
          } | null;
        } | null;
      } | null;
    }
  | null
  | undefined;

/** The text from Sanity, or the page's own text when the field is missing, blank or not a string. */
export function pageText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function isSize(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * The photo from Sanity in the shape of a static import, so `next/image` gets the same props, or
 * the page's own photo when the asset, its CDN address or its size is missing or of another type.
 */
export function pageImage(value: PageImageSource, fallback: StaticImageData): StaticImageData {
  const asset = value?.asset;
  // next.config.ts allows remote images only over HTTPS from the Sanity CDN; others would fail.
  const url = sanityCdnUrl(typeof asset?.url === "string" ? asset.url : undefined);
  const width = asset?.metadata?.dimensions?.width;
  const height = asset?.metadata?.dimensions?.height;
  if (!url || !isSize(width) || !isSize(height)) return fallback;
  return { src: url.toString(), width, height };
}
