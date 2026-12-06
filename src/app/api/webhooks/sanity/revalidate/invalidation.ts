import { SANITY_CACHE_TAGS } from "@/shared/api/server";

type PathToRevalidate = { path: string; type?: "page" };
export type Invalidation = { tags: string[]; paths: readonly PathToRevalidate[] };

const tourPaths: readonly PathToRevalidate[] = [
  { path: "/" },
  { path: "/tours" },
  { path: "/search" },
  { path: "/tours/[slug]", type: "page" },
];

const invalidationByType: Record<string, Invalidation> = {
  "tour-basic": { tags: [SANITY_CACHE_TAGS.tours], paths: tourPaths },
  "tour-to-date": { tags: [SANITY_CACHE_TAGS.tours], paths: tourPaths },
  "tour-category": {
    tags: [SANITY_CACHE_TAGS.tourCategories],
    paths: [{ path: "/" }, { path: "/tours" }],
  },
  country: { tags: [SANITY_CACHE_TAGS.countries], paths: [{ path: "/" }, { path: "/search" }] },
  faq: { tags: [SANITY_CACHE_TAGS.faq], paths: [{ path: "/" }] },
  doc: { tags: [SANITY_CACHE_TAGS.documents], paths: [{ path: "/about" }] },
  team: { tags: [SANITY_CACHE_TAGS.team], paths: [{ path: "/about" }] },
  review: {
    tags: [SANITY_CACHE_TAGS.reviews],
    paths: [{ path: "/" }, { path: "/about" }, { path: "/reviews" }],
  },
  siteSettings: {
    tags: [SANITY_CACHE_TAGS.siteSettings, SANITY_CACHE_TAGS.currency],
    paths: [{ path: "/" }, { path: "/contacts" }, { path: "/agent" }],
  },
  // The reviews intro on the home page document is also shown on /about.
  homePage: { tags: [SANITY_CACHE_TAGS.homePage], paths: [{ path: "/" }, { path: "/about" }] },
  aboutPage: { tags: [SANITY_CACHE_TAGS.aboutPage], paths: [{ path: "/about" }] },
  contactsPage: { tags: [SANITY_CACHE_TAGS.contactsPage], paths: [{ path: "/contacts" }] },
  corporatePage: { tags: [SANITY_CACHE_TAGS.corporatePage], paths: [{ path: "/corporate" }] },
  stepPage: { tags: [SANITY_CACHE_TAGS.stepPage], paths: [{ path: "/step" }] },
};

export function getInvalidationForType(documentType: string): Invalidation | undefined {
  return Object.hasOwn(invalidationByType, documentType)
    ? invalidationByType[documentType]
    : undefined;
}
