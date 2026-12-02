import "server-only";

import { SANITY_CACHE_TAGS, sanityClient, sanityFetchOptions } from "@/shared/api/server";

import {
  allActiveTourCategoriesQuery,
  allBasicToursWithPromotionQuery,
  allCountriesQuery,
  basicToursQuery,
  mainTourCategoriesQuery,
  searchToursQuery,
  tourPageQuery,
} from "./queries";

export function getCountries() {
  return sanityClient.fetch(
    allCountriesQuery,
    {},
    sanityFetchOptions(3600, [SANITY_CACHE_TAGS.countries]),
  );
}
export function getMainTourCategories() {
  return sanityClient.fetch(
    mainTourCategoriesQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tourCategories]),
  );
}
export function getActiveTourCategories() {
  return sanityClient.fetch(
    allActiveTourCategoriesQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tourCategories]),
  );
}
export function getBasicTours() {
  return sanityClient.fetch(
    basicToursQuery,
    { categoryId: null },
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
export function getSearchTours(params: { countryId: string | null; monthPattern: string | null }) {
  return sanityClient.fetch(
    searchToursQuery,
    params,
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
export function getTourPage(slug: string, departureId?: string) {
  return sanityClient.fetch(
    tourPageQuery,
    { slug, departureId: departureId || null },
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
export function getPromotionTours() {
  return sanityClient.fetch(
    allBasicToursWithPromotionQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
