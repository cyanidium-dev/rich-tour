import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { AboutPageContent } from "@/entities/site-content";

import { heroFallback } from "../model/content";
import AnimatedArrowDesk from "./AnimatedArrowDesk";
import AnimatedArrowMob from "./AnimatedArrowMob";

export default function Hero({ content }: { content?: AboutPageContent["hero"] | undefined }) {
  return (
    <section className="relative section-spacing overflow-hidden text-white">
      <Image
        src={pageImage(content?.image, heroFallback.image)}
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover object-left"
      />
      <Container className="relative pt-[128px] pb-[46px] xl:pt-[156px] xl:pb-[73px]">
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ x: -30 })}
          className="mb-[255px] text-center text-40med uppercase xl:mb-[212px] xl:text-48med"
        >
          {pageText(content?.title, heroFallback.title)}
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ x: 30, delay: 0.4 })}
          className="mx-auto max-w-[283px] text-center text-14reg sm:max-w-[430px] xl:text-16reg"
        >
          {pageText(content?.text, heroFallback.text)}
        </AnimatedWrapper>
        <AnimatedArrowMob />
        <AnimatedArrowDesk />
      </Container>
    </section>
  );
}
