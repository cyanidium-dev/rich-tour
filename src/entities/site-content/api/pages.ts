import "server-only";

import { SANITY_CACHE_TAGS, sanityClient, sanityFetchOptions } from "@/shared/api/server";
import { readOptional } from "@/shared/lib";

import {
  aboutPageQuery,
  contactsPageQuery,
  corporatePageQuery,
  homePageQuery,
  stepPageQuery,
} from "./pageQueries";

/**
 * Page content is optional: when Sanity fails or is slower than the deadline, the page shows the
 * texts and photos in its code (see readOptional).
 */
function readPage<T>(page: string, read: () => Promise<T>): Promise<T | null> {
  return readOptional(`Page content "${page}"`, read, null);
}

export function getHomePage() {
  return readPage("homePage", () =>
    sanityClient.fetch(homePageQuery, {}, sanityFetchOptions(300, [SANITY_CACHE_TAGS.homePage])),
  );
}

export function getAboutPage() {
  return readPage("aboutPage", () =>
    sanityClient.fetch(aboutPageQuery, {}, sanityFetchOptions(300, [SANITY_CACHE_TAGS.aboutPage])),
  );
}

export function getContactsPage() {
  return readPage("contactsPage", () =>
    sanityClient.fetch(
      contactsPageQuery,
      {},
      sanityFetchOptions(300, [SANITY_CACHE_TAGS.contactsPage]),
    ),
  );
}

export function getCorporatePage() {
  return readPage("corporatePage", () =>
    sanityClient.fetch(
      corporatePageQuery,
      {},
      sanityFetchOptions(300, [SANITY_CACHE_TAGS.corporatePage]),
    ),
  );
}

export function getStepPage() {
  return readPage("stepPage", () =>
    sanityClient.fetch(stepPageQuery, {}, sanityFetchOptions(300, [SANITY_CACHE_TAGS.stepPage])),
  );
}
