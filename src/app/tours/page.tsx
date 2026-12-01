import { Suspense } from "react";

import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import { Loader } from "@/shared/ui";
import type { TourShortInfo } from "@/entities/tour";
import { allActiveTourCategoriesQuery, basicToursQuery } from "@/entities/tour/server";
import type { TourCategory } from "@/widgets/tour-catalog";
import { TourCatalog as Tours } from "@/widgets/tour-catalog";

export default async function ToursPage() {
  const [tourCategories, tours] = await Promise.all([
    client.fetch<TourCategory[]>(
      allActiveTourCategoriesQuery,
      {},
      sanityFetchOptions(300, [SANITY_CACHE_TAGS.tourCategories]),
    ),
    client.fetch<TourShortInfo[]>(
      basicToursQuery,
      { categoryId: null },
      sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
    ),
  ]);

  return (
    <Suspense fallback={<Loader />}>
      <Tours categories={tourCategories} tours={tours} />
    </Suspense>
  );
}
