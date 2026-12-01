import { afterEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import {
  getActiveTourCategories,
  getBasicTours,
  getCountries,
  getMainTourCategories,
  getPromotionTours,
  getSearchTours,
  getTourPage,
} from "./catalog";
import {
  allActiveTourCategoriesQuery,
  allBasicToursWithPromotionQuery,
  allCountriesQuery,
  basicToursQuery,
  mainTourCategoriesQuery,
  searchToursQuery,
  tourPageQuery,
} from "./queries";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { fetch: vi.fn() } }));
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});
const search = { countryId: "fixture-country", monthPattern: "*-06-*" };
const operations = [
  {
    name: "countries",
    run: getCountries,
    query: allCountriesQuery,
    params: {},
    seconds: 3600,
    tag: "countries",
  },
  {
    name: "main categories",
    run: getMainTourCategories,
    query: mainTourCategoriesQuery,
    params: {},
    seconds: 300,
    tag: "tour-categories",
  },
  {
    name: "active categories",
    run: getActiveTourCategories,
    query: allActiveTourCategoriesQuery,
    params: {},
    seconds: 300,
    tag: "tour-categories",
  },
  {
    name: "basic tours",
    run: getBasicTours,
    query: basicToursQuery,
    params: { categoryId: null },
    seconds: 300,
    tag: "tours",
  },
  {
    name: "search",
    run: () => getSearchTours(search),
    query: searchToursQuery,
    params: search,
    seconds: 300,
    tag: "tours",
  },
  {
    name: "tour page",
    run: () => getTourPage("fixture-slug", "fixture-departure"),
    query: tourPageQuery,
    params: { slug: "fixture-slug", departureId: "fixture-departure" },
    seconds: 300,
    tag: "tours",
  },
  {
    name: "promotions",
    run: getPromotionTours,
    query: allBasicToursWithPromotionQuery,
    params: {},
    seconds: 300,
    tag: "tours",
  },
];
for (const mode of ["production", "development"]) {
  it.each(operations)(
    `reads $name with the original query, parameters and cache in ${mode}`,
    async ({ run, query, params, seconds, tag }) => {
      vi.stubEnv("NODE_ENV", mode);
      const result = { fixture: true };
      vi.mocked(sanityClient.fetch).mockResolvedValue(result as never);
      expect(await run()).toBe(result);
      expect(sanityClient.fetch).toHaveBeenCalledExactlyOnceWith(
        query,
        params,
        mode === "development"
          ? { cache: "no-store" }
          : { next: { revalidate: seconds, tags: [tag] } },
      );
    },
  );
}
it.each([undefined, ""])("keeps a missing departure %s as null", async (departureId) => {
  vi.stubEnv("NODE_ENV", "production");
  vi.mocked(sanityClient.fetch).mockResolvedValue(null as never);
  expect(await getTourPage("fixture-slug", departureId)).toBeNull();
  expect(sanityClient.fetch).toHaveBeenCalledExactlyOnceWith(
    tourPageQuery,
    { slug: "fixture-slug", departureId: null },
    { next: { revalidate: 300, tags: ["tours"] } },
  );
});
