import Image from "next/image";

import { pageImage } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { ContactsPageContent, SiteContacts } from "@/entities/site-content";

import { galleryFallback as fallback } from "../model/content";
import Address from "./Address";
import AnimatedArrow from "./AnimatedArrow";
import Email from "./Email";
import Phones from "./Phones";
import SocialList from "./SocialList";

type ContactsInfoProps = {
  contacts: SiteContacts | null;
  gallery?: ContactsPageContent["gallery"] | undefined;
};

export default function ContactsInfo({ contacts, gallery }: ContactsInfoProps) {
  return (
    <section className="section-spacing">
      <Container className="relative">
        <AnimatedArrow />
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-[60px] text-center text-36med xl:mb-10 xl:text-40med"
        >
          Наші контакти
        </AnimatedWrapper>
        <div className="flex flex-col gap-5 lg:flex-row">
          <AnimatedWrapper
            animation={fadeInAnimation({ x: -30, delay: 0.4 })}
            className="flex flex-col gap-y-5 lg:w-[calc(25%-15px)]"
          >
            <Address contacts={contacts} />
            <Phones contacts={contacts} />
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ scale: 0.95, delay: 0.4 })}
            className="relative h-[229px] w-full overflow-hidden rounded-xl lg:aspect-[265/398] lg:h-auto lg:w-[calc(25%-15px)]"
          >
            <Image
              src={pageImage(gallery?.first, fallback.first)}
              alt="mountain road"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            className="flex flex-col gap-y-5 lg:w-[calc(33.5%-15px)]"
          >
            <div className="relative hidden overflow-hidden rounded-xl lg:block lg:aspect-[311/253] xl:aspect-[360/253]">
              <Image
                src={pageImage(gallery?.third, fallback.third)}
                alt="mountains"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <Email contacts={contacts} />
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ x: 30, delay: 0.4 })}
            className="relative flex flex-col justify-end gap-y-5 lg:w-[calc(16.5%-15px)]"
          >
            <SocialList contacts={contacts} />
            <div className="relative h-[229px] w-full overflow-hidden rounded-xl lg:h-[209px]">
              <Image
                src={pageImage(gallery?.second, fallback.second)}
                alt="european town"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </AnimatedWrapper>
        </div>
      </Container>
    </section>
  );
}
