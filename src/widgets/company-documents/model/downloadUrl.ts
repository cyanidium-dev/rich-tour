/**
 * The documents file link: a trimmed absolute HTTPS URL. Sanity's CDN serves a file as an
 * attachment when the `dl` parameter is present; an empty value keeps the original file name.
 */
export function documentsDownloadUrl(value: string | null | undefined): string | undefined {
  const address = value?.trim();
  if (!address || !URL.canParse(address)) return undefined;
  const url = new URL(address);
  if (url.protocol !== "https:") return undefined;
  if (url.hostname === "cdn.sanity.io") url.searchParams.set("dl", "");
  return url.toString();
}
