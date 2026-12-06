import "server-only";

import { unstable_rethrow } from "next/navigation";

import { SANITY_CACHE_TAGS, sanityClient, sanityFetchOptions } from "@/shared/api/server";
import { formatErrorDetails } from "@/shared/lib";

import {
  aboutPageQuery,
  contactsPageQuery,
  corporatePageQuery,
  homePageQuery,
  stepPageQuery,
} from "./pageQueries";

/**
 * How long a page waits for its content before it shows the texts and photos in its code. On a cache
 * miss the page is rendered after this read, so a slow Sanity must not hold the visitor.
 */
export const PAGE_CONTENT_DEADLINE_MS = 3000;

const timedOut = Symbol("timed out");

/**
 * Page content is optional: when Sanity fails or is slower than the deadline, the page shows the
 * texts and photos in its code, so the problem is logged and the reader returns null. Errors
 * Next.js throws to control rendering are passed on. The request itself is not aborted: an abort
 * signal would stop Next.js from sharing one request between the page and its widgets.
 */
async function readPage<T>(page: string, read: () => Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<typeof timedOut>((resolve) => {
    timer = setTimeout(() => resolve(timedOut), PAGE_CONTENT_DEADLINE_MS);
  });
  try {
    const result = await Promise.race([read(), deadline]);
    if (result !== timedOut) return result;
    console.error(
      `Page content "${page}" took longer than ${String(PAGE_CONTENT_DEADLINE_MS)} ms; showing the page's own content.`,
    );
    return null;
  } catch (error) {
    unstable_rethrow(error);
    console.error(`Page content "${page}" could not be loaded:`, formatErrorDetails(error));
    return null;
  } finally {
    clearTimeout(timer);
  }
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
