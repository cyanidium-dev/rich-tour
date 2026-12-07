import { readOptional } from "@/shared/lib";
import { getHomePage } from "@/entities/site-content/server";
import { getCountries } from "@/entities/tour/server";
import { countryOptions } from "@/features/tour-search";
import { Benefits } from "@/widgets/company-benefits";
import { CorporateService } from "@/widgets/corporate-service";
import { Faq } from "@/widgets/faq/server";
import { Promotion } from "@/widgets/promotion-tours/server";
import { Reviews } from "@/widgets/review-highlights/server";
import { SmartTours } from "@/widgets/smart-tours/server";
import { Tours } from "@/widgets/tour-categories/server";
import { Hero } from "@/widgets/tour-search-hero";

export default async function Home() {
  const [countries, content] = await Promise.all([
    // Without countries the search shows an empty country list.
    readOptional("Countries", () => getCountries(), []),
    getHomePage(),
  ]);
  const countrySearchOptions = countryOptions(countries);

  return (
    <>
      <Hero countries={countrySearchOptions} content={content?.hero} />
      <Tours
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The tours block may be missing from an older Sanity page document.
        text={content?.tours?.text}
      />
      <Promotion />
      <Benefits content={content?.benefits} />
      <SmartTours content={content?.smartTours} />
      <Reviews
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The reviews block may be missing from an older Sanity page document.
        text={content?.reviews?.text}
      />
      <Faq />
      <CorporateService content={content?.corporateService} />
    </>
  );
}
