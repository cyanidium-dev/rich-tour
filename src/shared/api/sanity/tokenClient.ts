import "server-only";

import type { ClientConfig } from "@sanity/client";

import sanityClient from "./client";

export function getSanityTokenClient(token: string | undefined, config?: ClientConfig) {
  return sanityClient.withConfig({ token, useCdn: false, ...config });
}
