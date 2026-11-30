import "server-only";

import { siteContactsQuery } from "@/lib/sanity/queries";

import { sanityFetchOptions } from "./cacheOptions";
import { SANITY_CACHE_TAGS } from "./cacheTags";
import client from "./client";

export function getSiteContacts<TContacts>() {
  return client.fetch<TContacts | null>(
    siteContactsQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.siteSettings]),
  );
}
