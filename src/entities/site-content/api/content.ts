import "server-only";

import { SANITY_CACHE_TAGS, sanityClient, sanityFetchOptions } from "@/shared/api/server";

import { allDocQuery, allFaqQuery, allTeamQuery, siteSettingsQuery } from "./queries";

export function getFaq() {
  return sanityClient.fetch(allFaqQuery, {}, sanityFetchOptions(300, [SANITY_CACHE_TAGS.faq]));
}

export function getDocuments() {
  return sanityClient.fetch(
    allDocQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.documents]),
  );
}

export function getTeam() {
  return sanityClient.fetch(allTeamQuery, {}, sanityFetchOptions(300, [SANITY_CACHE_TAGS.team]));
}

export function getSiteSettings() {
  return sanityClient.fetch(
    siteSettingsQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.siteSettings]),
  );
}
