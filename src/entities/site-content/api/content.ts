import "server-only";

import { SANITY_CACHE_TAGS, sanityClient, sanityFetchOptions } from "@/shared/api/server";

import type { RawDocument, RawTeamMember, SiteSettings } from "../model/types";
import { allDocQuery, allFaqQuery, allTeamQuery, siteSettingsQuery } from "./queries";

export function getFaq() {
  return sanityClient.fetch<Array<{ _id: string; title: string; text: string }> | null>(
    allFaqQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.faq]),
  );
}

export function getDocuments() {
  return sanityClient.fetch<RawDocument[] | null>(
    allDocQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.documents]),
  );
}

export function getTeam() {
  return sanityClient.fetch<RawTeamMember[] | null>(
    allTeamQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.team]),
  );
}

export function getSiteSettings() {
  return sanityClient.fetch<SiteSettings>(
    siteSettingsQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.siteSettings]),
  );
}
