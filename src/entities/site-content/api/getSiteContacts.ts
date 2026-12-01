import "server-only";

import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";

import type { SiteContacts } from "../model/types";
import { siteContactsQuery } from "./queries";

export function getSiteContacts() {
  return client.fetch<SiteContacts | null>(
    siteContactsQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.siteSettings]),
  );
}
