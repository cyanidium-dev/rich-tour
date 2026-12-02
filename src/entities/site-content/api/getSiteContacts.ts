import "server-only";

import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";

import { siteContactsQuery } from "./queries";

export function getSiteContacts() {
  return client.fetch(
    siteContactsQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.siteSettings]),
  );
}
