import { sanityCdnUrl } from "@/shared/lib";

/**
 * The documents file link, only for a file on the Sanity CDN: the CDN serves it as an attachment
 * when the `dl` parameter is present, and an empty value keeps the original file name. Another
 * host could open the file in a tab instead, so it gets no link.
 */
export function documentsDownloadUrl(value: string | null | undefined): string | undefined {
  const url = sanityCdnUrl(value);
  if (!url) return undefined;
  url.searchParams.set("dl", "");
  return url.toString();
}
