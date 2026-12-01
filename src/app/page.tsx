import { getCountries } from "@/entities/tour/server";
import { Benefits } from "@/widgets/company-benefits";
import { CorporateService } from "@/widgets/corporate-service";
import { Faq } from "@/widgets/faq/server";
import { Promotion } from "@/widgets/promotion-tours/server";
import { Reviews } from "@/widgets/review-highlights/server";
import { SmartTours } from "@/widgets/smart-tours/server";
import { Tours } from "@/widgets/tour-categories/server";
import { Hero } from "@/widgets/tour-search-hero";

export default async function Home() {
  const countries = await getCountries();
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
