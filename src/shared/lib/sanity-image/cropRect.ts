// Sanity returns null for a missing field; the reader treats null and undefined alike.
export type ImageCropSides = {
  left?: number | null | undefined;
  top?: number | null | undefined;
  right?: number | null | undefined;
  bottom?: number | null | undefined;
};

export type ImageRect = { x: number; y: number; width: number; height: number };

function isCropSide(side: number | null | undefined): side is number {
  return typeof side === "number" && Number.isFinite(side) && side >= 0 && side < 1;
}

/** Every side is a share of the image from 0 up to, not including, 1. */
export function isUsableCrop(crop: ImageCropSides): boolean {
  return (
    isCropSide(crop.left) &&
    isCropSide(crop.top) &&
    isCropSide(crop.right) &&
    isCropSide(crop.bottom)
  );
}

/**
 * The pixel rectangle left after cutting each side's share of the image, as the Sanity CDN `rect`
 * parameter expects it; undefined for an unusable crop.
 */
export function cropRect(
  imageWidth: number,
  imageHeight: number,
  crop: ImageCropSides | null | undefined,
): ImageRect | undefined {
  if (!crop) return undefined;
  const { left, top, right, bottom } = crop;
  if (!isCropSide(left) || !isCropSide(top) || !isCropSide(right) || !isCropSide(bottom))
    return undefined;
  const x = Math.round(imageWidth * left);
  const y = Math.round(imageHeight * top);
  const width = imageWidth - x - Math.round(imageWidth * right);
  const height = imageHeight - y - Math.round(imageHeight * bottom);
  if (width <= 0 || height <= 0) return undefined;
  return { x, y, width, height };
}

export function rectParameter({ x, y, width, height }: ImageRect): string {
  return `${x},${y},${width},${height}`;
}
