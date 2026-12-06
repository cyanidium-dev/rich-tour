import Image from "next/image";
import Link from "next/link";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation, MainButton } from "@/shared/ui";
import type { HomePageContent } from "@/entities/site-content";

import { corporateServiceFallback as fallback } from "../model/content";
import AnimatedArrow from "./AnimatedArrow";

export default function CorporateService({
  content,
}: {
  content?: HomePageContent["corporateService"] | undefined;
}) {
  return (
    <section className="section-spacing text-white">
      <Container>
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30 })}
          className="relative overflow-hidden rounded-xl"
        >
          <Image
            src={pageImage(content?.image, fallback.image)}
            alt="background"
            className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
          />
          <AnimatedArrow />
          <div className="relative z-10 px-7 py-10 xl:pt-14 xl:pb-7">
            <AnimatedWrapper
              as="h2"
              animation={fadeInAnimation({ x: 30, delay: 0.4 })}
              className="mb-1 text-center text-16reg xl:text-24reg"
            >
              {pageText(content?.subtitle, fallback.subtitle)}
            </AnimatedWrapper>
            <AnimatedWrapper
              as="p"
              animation={fadeInAnimation({ x: -30, delay: 0.4 })}
              className="mx-auto mb-8 max-w-[514px] text-center text-32med xl:mb-7 xl:max-w-[867px] xl:text-48med"
            >
              {pageText(content?.title, fallback.title)}
            </AnimatedWrapper>
            <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.8 })}>
              <Link href="/corporate">
                <MainButton
                  variant="white"
                  className="mx-auto mb-[118px] h-12 w-[203px] text-14med xl:mb-[171px]"
                >
                  Переглянути
                </MainButton>
              </Link>
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30, delay: 1.2 })}
              as="p"
              className="mx-auto max-w-[545px] text-center text-14reg xl:text-16reg"
            >
              {pageText(content?.text, fallback.text)}
            </AnimatedWrapper>
          </div>
        </AnimatedWrapper>
      </Container>
    </section>
  );
}
