import { getCorporatePage } from "@/entities/site-content/server";
import { CorporateIntro as Hero } from "@/widgets/corporate-intro";
import { CorporateOffers as Offers } from "@/widgets/corporate-offers";

export default async function CorporatePage() {
  const content = await getCorporatePage();
  return (
    <>
      <Hero content={content?.hero} />
      <Offers content={content?.offers} />
    </>
  );
}
