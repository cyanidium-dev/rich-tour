import { Suspense } from "react";

import { Loader } from "@/shared/ui";
import { getActiveTourCategories, getBasicTours } from "@/entities/tour/server";
import { TourCatalog as Tours } from "@/widgets/tour-catalog";

export default async function ToursPage() {
  const [tourCategories, tours] = await Promise.all([getActiveTourCategories(), getBasicTours()]);

  return (
    <Suspense fallback={<Loader />}>
      <Tours categories={tourCategories} tours={tours} />
    </Suspense>
  );
}
