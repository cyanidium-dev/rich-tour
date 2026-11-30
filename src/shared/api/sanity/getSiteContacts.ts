import "server-only";

import type { SiteContacts } from "@/shared/config";
import { siteContactsQuery } from "@/lib/sanity/queries";

import { sanityFetchOptions } from "./cacheOptions";
import { SANITY_CACHE_TAGS } from "./cacheTags";
import client from "./client";

export function getSiteContacts() {
  return client.fetch<SiteContacts | null>(
    siteContactsQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.siteSettings]),
  );
}
