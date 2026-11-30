import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import { Benefits } from "@/widgets/company-benefits";
import { CorporateService } from "@/widgets/corporate-service";
import { Faq } from "@/widgets/faq/server";
import { Promotion } from "@/widgets/promotion-tours/server";
import { Reviews } from "@/widgets/review-highlights/server";
import { SmartTours } from "@/widgets/smart-tours/server";
import { Tours } from "@/widgets/tour-categories/server";
import { Hero } from "@/widgets/tour-search-hero";
import { allCountriesQuery } from "@/lib/sanity/queries";

export default async function Home() {
  const countries = await client.fetch<Array<{ _id: string; title: string }>>(
    allCountriesQuery,
    {},
    sanityFetchOptions(3600, [SANITY_CACHE_TAGS.countries]),
  );
  const countryOptions = countries.map((country) => ({
    key: country._id,
    label: country.title,
  }));

  return (
    <>
      <Hero countries={countryOptions} />
      <Tours />
      <Promotion />
      <Benefits />
      <SmartTours />
      <Reviews />
      <Faq />
      <CorporateService />
    </>
  );
}
