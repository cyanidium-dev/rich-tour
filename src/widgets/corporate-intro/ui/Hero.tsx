import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { CorporatePageContent } from "@/entities/site-content";

import { heroFallback } from "../model/content";
import AnimatedArrow from "./AnimatedArrow";

export default function Hero({ content }: { content?: CorporatePageContent["hero"] | undefined }) {
  return (
    <section className="relative section-spacing overflow-hidden">
      <Image
        src={pageImage(content?.image, heroFallback.image)}
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover object-left"
      />
      <Container className="relative pt-[128px] pb-[46px] text-white xl:pt-[74px] xl:pb-[75px]">
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ x: -30 })}
          className="mx-auto mb-[192px] max-w-[334px] text-center text-32med uppercase xl:mb-[233px] xl:max-w-[513px] xl:text-40med"
        >
          {pageText(content?.title, heroFallback.title)}
        </AnimatedWrapper>
        <AnimatedWrapper
          animation={fadeInAnimation({ x: 30, delay: 0.6 })}
          as="p"
          className="mx-auto max-w-[303px] text-center text-14reg md:max-w-[476px] xl:text-16reg"
        >
          {pageText(content?.text, heroFallback.text)}
        </AnimatedWrapper>
        <AnimatedArrow />
      </Container>
    </section>
  );
}
