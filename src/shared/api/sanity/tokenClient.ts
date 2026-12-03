import "server-only";

import type { ClientConfig } from "@sanity/client";

import sanityClient from "./client";

export function getSanityTokenClient(token: string | undefined, config?: ClientConfig) {
  return sanityClient.withConfig(
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Sanity accepts an undefined token at runtime; preserve the explicit key and config override order despite the SDK optional type.
    { token, useCdn: false, ...config } as ClientConfig,
  );
}
