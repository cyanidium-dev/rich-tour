import { cropRect, isUsableCrop, rectParameter } from "@/shared/lib";

// Sanity returns null for a missing projected field; the reader treats null and undefined alike.
export type TourImageSource = {
  url?: string | null;
  asset?: { url?: string | null } | null;
  displayCrops?: Record<
    string,
    { left?: number; top?: number; right?: number; bottom?: number }
  > | null;
};

/** Resolve a saved Sanity crop without changing the original asset or legacy URLs. */
export function tourImageUrl(
  image: TourImageSource | null | undefined,
  preset: string,
): string | undefined {
  const source = image?.url ?? image?.asset?.url ?? undefined;
  const crop = image?.displayCrops?.[preset];
  if (!source || !crop) return source;
  // The crop sides are read and checked before the URL is parsed, outside the fallback, as they
  // always were.
  const { left, top, right, bottom } = crop;
  const sides = { left, top, right, bottom };
  if (!isUsableCrop(sides)) return source;
  try {
    const url = new URL(source);
    if (url.hostname !== "cdn.sanity.io") return source;
    const match = url.pathname.match(/-(\d+)x(\d+)\.[a-z0-9]+$/i);
    if (!match) return source;
    const rect = cropRect(Number(match[1]), Number(match[2]), sides);
    if (!rect) return source;
    url.searchParams.set("rect", rectParameter(rect));
    return url.toString();
  } catch {
    return source;
  }
}
