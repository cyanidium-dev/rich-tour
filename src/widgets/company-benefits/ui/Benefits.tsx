import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { HomePageContent } from "@/entities/site-content";

import { benefitsFallback as fallback } from "../model/content";
import { benefitStats } from "../model/stats";
import AnimatedArrow from "./AnimatedArrow";
import BenefitsList from "./BenefitsList";

export default function Benefits({
  content,
}: {
  content?: HomePageContent["benefits"] | undefined;
}) {
  return (
    <section className="relative section-spacing">
      <AnimatedArrow />
      <Container className="gap-x-5 md:flex">
        <div className="mb-10 md:mb-0 md:w-[40.6%]">
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30 })}
            className="mb-7 md:mb-12 lg:mb-[44px] xl:mb-7"
          >
            <Image src={pageImage(content?.image, fallback.image)} alt="man with luggage" />
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            as="h2"
            className="mb-[14px] max-w-[269px] text-36med xl:mb-5 xl:max-w-[389px] xl:text-48med"
          >
            {pageText(content?.title, fallback.title)}
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            as="p"
            className="max-w-[269px] text-14reg xl:max-w-[455px] xl:text-20reg"
          >
            {pageText(content?.text, fallback.text)}
          </AnimatedWrapper>
        </div>
        <div className="md:w-[57.6%]">
          <BenefitsList benefits={benefitStats(content?.stats, fallback.stats)} />
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.8 })}
            className="rounded-xl p-5 shadow-benefits xl:py-[22px]"
          >
            <div className="items-center gap-5 md:flex">
              <div className="mb-5 h-[94px] w-full overflow-hidden rounded-md md:mb-0 md:min-h-full md:w-[56px] lg:w-[146px]">
                <Image
                  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The benefits card can be missing from an older Sanity page document.
                  src={pageImage(content?.card?.image, fallback.card.image)}
                  alt="sea"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="lg:w-[calc(100%-166px] w-[calc(100%-76px)]">
                <h3 className="mb-2 text-20med text-main xl:text-24med">
                  {
                    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The benefits card can be missing from an older Sanity page document.
                    pageText(content?.card?.title, fallback.card.title)
                  }
                </h3>
                <p className="text-14light">
                  {
                    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The benefits card can be missing from an older Sanity page document.
                    pageText(content?.card?.text, fallback.card.text)
                  }
                </p>
              </div>
            </div>
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 1.2 })}
            className="mt-5 hidden md:block"
          >
            <Image src={pageImage(content?.imageWide, fallback.imageWide)} alt="airplane" />
          </AnimatedWrapper>
        </div>
      </Container>
    </section>
  );
}
