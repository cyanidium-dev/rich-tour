import Image from "next/image";

import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { SiteContacts } from "@/entities/site-content";

import imageAsset4 from "../assets/contacts/contactsInfo/imageOne.webp";
import imageAsset5 from "../assets/contacts/contactsInfo/imageThree.webp";
import imageAsset6 from "../assets/contacts/contactsInfo/imageTwo.webp";
import Address from "./Address";
import AnimatedArrow from "./AnimatedArrow";
import Email from "./Email";
import Phones from "./Phones";
import SocialList from "./SocialList";

export default function ContactsInfo({ contacts }: { contacts: SiteContacts | null }) {
  return (
    <section className="mb-[148px] xl:mb-[180px]">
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
            className="relative h-[229px] w-full overflow-hidden rounded-[12px] lg:aspect-[265/398] lg:h-auto lg:w-[calc(25%-15px)]"
          >
            <Image
              src={imageAsset4}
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
            <div className="relative hidden overflow-hidden rounded-[12px] lg:block lg:aspect-[311/253] xl:aspect-[360/253]">
              <Image
                src={imageAsset5}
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
            <div className="relative h-[229px] w-full overflow-hidden rounded-[12px] lg:h-[209px]">
              <Image
                src={imageAsset6}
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
