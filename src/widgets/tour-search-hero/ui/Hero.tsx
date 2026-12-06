import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { HomePageContent } from "@/entities/site-content";
import { SearchForm } from "@/features/tour-search";
import type { SearchOption } from "@/features/tour-search";

import { heroFallback } from "../model/content";
import AnimatedArrow from "./AnimatedArrow";

type HeroProps = {
  countries: SearchOption[];
  content?: HomePageContent["hero"] | undefined;
};

export default function Hero({ countries, content }: HeroProps) {
  return (
    <section className="relative section-spacing overflow-hidden">
      <Image
        src={pageImage(content?.image, heroFallback.image)}
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover"
      />
      <Container className="relative pt-[35px] pb-[70px] xl:pt-[44px] xl:pb-[34px]">
        <AnimatedArrow />
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ x: -30 })}
          className="mx-auto mb-[110px] max-w-[283px] text-center text-14reg text-white md:max-w-[548px] xl:mb-[89px] xl:text-16reg"
        >
          {pageText(content?.title, heroFallback.title)}
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ x: 30 })}
          className="mx-auto mb-[70px] max-w-[259px] text-center text-32med text-white uppercase md:max-w-[692px] xl:mb-[88px] xl:text-48med"
        >
          {pageText(content?.text, heroFallback.text)}
        </AnimatedWrapper>

        <SearchForm countries={countries} />
      </Container>
    </section>
  );
}
