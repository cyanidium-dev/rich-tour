import { getAboutPage, getHomePage } from "@/entities/site-content/server";
import { CompanyDocuments as Documents } from "@/widgets/company-documents/server";
import { CompanyIntro as Hero } from "@/widgets/company-intro";
import { CompanyMission as Mission } from "@/widgets/company-mission";
import { Reviews } from "@/widgets/review-highlights/server";
import { Team } from "@/widgets/team/server";

export default async function AboutPage() {
  // The reviews intro is edited once, on the home page document.
  const [content, home] = await Promise.all([getAboutPage(), getHomePage()]);
  return (
    <>
      <Hero content={content?.hero} />
      <Mission content={content?.mission} />
      <Team
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The team block may be missing from an older Sanity page document.
        text={content?.team?.text}
      />
      <Documents />
      <Reviews
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The reviews block may be missing from an older Sanity page document.
        text={home?.reviews?.text}
      />
    </>
  );
}
