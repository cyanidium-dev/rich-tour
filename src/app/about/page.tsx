import { CompanyDocuments as Documents } from "@/widgets/company-documents/server";
import { CompanyIntro as Hero } from "@/widgets/company-intro";
import { CompanyMission as Mission } from "@/widgets/company-mission";
import { Reviews } from "@/widgets/review-highlights/server";
import { Team } from "@/widgets/team/server";

export default function AboutPage() {
  return (
    <>
      <Hero />
      <Mission />
      <Team />
      <Documents />
      <Reviews />
    </>
  );
}
