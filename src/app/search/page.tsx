import { Suspense } from "react";

import { Loader } from "@/shared/ui";
import { getCountries, getSearchTours } from "@/entities/tour/server";
import { countryOptions } from "@/features/tour-search";
import { TourSearchResults as Search } from "@/widgets/tour-search-results";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; month?: string }>;
}) {
  const { country, month } = await searchParams;
  const validMonth = month && /^(0[1-9]|1[0-2])$/.test(month) ? month : undefined;
  const [countries, tours] = await Promise.all([
    getCountries(),
    getSearchTours({
      countryId: country || null,
      monthPattern: validMonth ? `*-${validMonth}-*` : null,
    }),
  ]);
  const countrySearchOptions = countryOptions(countries);

  return (
    <Suspense fallback={<Loader />}>
      <Search countries={countrySearchOptions} tours={tours} country={country} month={validMonth} />
    </Suspense>
  );
}
