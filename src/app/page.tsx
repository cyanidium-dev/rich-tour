import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import { CorporateService } from "@/widgets/corporate-service";
import { Benefits } from "@/widgets/home-benefits";
import { Faq } from "@/widgets/home-faq/server";
import { Hero } from "@/widgets/home-hero";
import { Promotion } from "@/widgets/home-promotion/server";
import { Tours } from "@/widgets/home-tours/server";
import { Reviews } from "@/widgets/review-highlights/server";
import { SmartTours } from "@/widgets/smart-tours/server";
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
