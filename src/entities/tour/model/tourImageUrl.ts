// Sanity returns null for a missing projected field; the reader treats null and undefined alike.
export type TourImageSource = {
  url?: string | null;
  asset?: { url?: string | null } | null;
  displayCrops?: Record<
    string,
    { left?: number; top?: number; right?: number; bottom?: number }
  > | null;
};

function isCropSide(side: number | undefined): side is number {
  return typeof side === "number" && Number.isFinite(side) && side >= 0 && side < 1;
}

/** Resolve a saved Sanity crop without changing the original asset or legacy URLs. */
export function tourImageUrl(
  image: TourImageSource | null | undefined,
  preset: string,
): string | undefined {
  const source = image?.url ?? image?.asset?.url ?? undefined;
  const crop = image?.displayCrops?.[preset];
  if (!source || !crop) return source;
  const { left, top, right, bottom } = crop;
  if (!isCropSide(left) || !isCropSide(top) || !isCropSide(right) || !isCropSide(bottom))
    return source;
  try {
    const url = new URL(source);
    if (url.hostname !== "cdn.sanity.io") return source;
    const match = url.pathname.match(/-(\d+)x(\d+)\.[a-z0-9]+$/i);
    if (!match) return source;
    const imageWidth = Number(match[1]);
    const imageHeight = Number(match[2]);
    const x = Math.round(imageWidth * left);
    const y = Math.round(imageHeight * top);
    const width = imageWidth - x - Math.round(imageWidth * right);
    const height = imageHeight - y - Math.round(imageHeight * bottom);
    if (width <= 0 || height <= 0) return source;
    url.searchParams.set("rect", `${x},${y},${width},${height}`);
    return url.toString();
  } catch {
    return source;
  }
}
