import { readOptional } from "@/shared/lib";
import { Container, LogoLink } from "@/shared/ui";
import { Socials } from "@/entities/site-content";
import { getSiteContacts } from "@/entities/site-content/server";
import CallBack from "@/widgets/site-footer/ui/CallBack";
import Contacts from "@/widgets/site-footer/ui/Contacts";
import FooterAnimation from "@/widgets/site-footer/ui/FooterAnimation";
import Map from "@/widgets/site-footer/ui/Map";
import Schedule from "@/widgets/site-footer/ui/Schedule";

export default async function Footer() {
  // Without settings the footer keeps its logo and callback form, without contacts.
  const contacts = await readOptional("Site contacts", () => getSiteContacts(), null);
  return (
    <footer className="w-dvw overflow-hidden bg-black">
      <FooterAnimation>
        <Container className="gap-x-[128px] pt-[64px] pb-20 xl:flex">
          <div className="xl:my-auto">
            <LogoLink className="mx-auto mb-[58px] h-auto w-[127px] text-white" />
          </div>
          <div className="w-full justify-between gap-x-5 md:flex xl:gap-x-[68px]">
            <div className="md:w-[calc(33.3%-13.3px)] xl:w-[calc(33.3%-35.3px)]">
              <Contacts contacts={contacts} />
              <Socials contacts={contacts} className="mx-auto my-8 max-w-[246px] text-white" />
            </div>
            <div className="md:w-[calc(33.3%-13.3px)] xl:w-[calc(33.3%-63.3px)]">
              <Schedule contacts={contacts} />
              <CallBack className="mx-auto max-w-[246px] md:mx-0" />
            </div>
            <div className="md:w-[calc(33.3%-13.3px)] xl:w-[calc(33.3%-17.3px)]">
              <Map contacts={contacts} />
            </div>
          </div>
        </Container>
      </FooterAnimation>
    </footer>
  );
}
