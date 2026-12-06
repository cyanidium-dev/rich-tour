import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { ContactsPageContent } from "@/entities/site-content";

import { heroFallback } from "../model/content";

export default function Hero({ content }: { content?: ContactsPageContent["hero"] | undefined }) {
  return (
    <section className="relative section-spacing">
      <Image
        src={pageImage(content?.image, heroFallback.image)}
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover object-left"
      />
      <Container className="pt-[128px] pb-[46px] text-white xl:pt-[103px] xl:pb-[95px]">
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-[272px] text-center text-40med uppercase xl:mb-[243px] xl:text-48med"
        >
          {pageText(content?.title, heroFallback.title)}
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ y: 30, delay: 0.4 })}
          className="mx-auto max-w-[283px] text-center text-14reg md:max-w-[428px] xl:text-16reg"
        >
          {pageText(content?.text, heroFallback.text)}
        </AnimatedWrapper>
      </Container>
    </section>
  );
}
