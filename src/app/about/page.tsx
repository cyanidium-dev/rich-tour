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
      <Team text={content?.team?.text} />
      <Documents />
      <Reviews text={home?.reviews?.text} />
    </>
  );
}
