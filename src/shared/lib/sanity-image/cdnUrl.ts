/**
 * A trimmed HTTPS address on the Sanity CDN, or `undefined`. Matches `images.remotePatterns` in
 * `next.config.ts` (protocol and host; any port and path) and also refuses credentials in the
 * address: fetch and Next's image loader reject such URLs.
 */
export function sanityCdnUrl(value: string | null | undefined): URL | undefined {
  const address = value?.trim();
  if (!address || !URL.canParse(address)) return undefined;
  const url = new URL(address);
  if (url.protocol !== "https:" || url.hostname !== "cdn.sanity.io") return undefined;
  if (url.username || url.password) return undefined;
  return url;
}
