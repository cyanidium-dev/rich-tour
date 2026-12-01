import "server-only";

import {
  getSanityTokenClient,
  SANITY_CACHE_TAGS,
  sanityClient,
  sanityFetchOptions,
} from "@/shared/api/server";

import { parseReviews } from "../model/parseReviews";
import { allReviewsQuery, lastReviewsQuery } from "./queries";

export async function getReviews(last = false) {
  return parseReviews(
    await sanityClient.fetch<unknown>(
      last ? lastReviewsQuery : allReviewsQuery,
      {},
      sanityFetchOptions(300, [SANITY_CACHE_TAGS.reviews]),
    ),
  );
}

export function createReview(
  token: string,
  review: { name: string; phone: string; message: string },
) {
  return getSanityTokenClient(token).create({
    _type: "review",
    name: review.name.trim(),
    phone: review.phone,
    text: review.message,
    verified: false,
  });
}
