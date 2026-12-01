import "server-only";

import { SANITY_CACHE_TAGS, sanityClient, sanityFetchOptions } from "@/shared/api/server";

import type { RawTourPage } from "../model/mapTourPage";
import type { TourImageSource } from "../model/tourImageUrl";
import type { TourShortInfo } from "../model/types";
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
  return sanityClient.fetch<Array<{ _id: string; title: string }>>(
    allCountriesQuery,
    {},
    sanityFetchOptions(3600, [SANITY_CACHE_TAGS.countries]),
  );
}
export function getMainTourCategories() {
  return sanityClient.fetch<Array<{ title: string; image: TourImageSource }> | null>(
    mainTourCategoriesQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tourCategories]),
  );
}
export function getActiveTourCategories() {
  return sanityClient.fetch<Array<{ _id: string; title: string }>>(
    allActiveTourCategoriesQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tourCategories]),
  );
}
export function getBasicTours() {
  return sanityClient.fetch<TourShortInfo[]>(
    basicToursQuery,
    { categoryId: null },
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
export function getSearchTours(params: { countryId: string | null; monthPattern: string | null }) {
  return sanityClient.fetch<TourShortInfo[]>(
    searchToursQuery,
    params,
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
export function getTourPage(slug: string, departureId?: string) {
  return sanityClient.fetch<RawTourPage | null>(
    tourPageQuery,
    { slug, departureId: departureId || null },
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
export function getPromotionTours() {
  return sanityClient.fetch<TourShortInfo[]>(
    allBasicToursWithPromotionQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );
}
