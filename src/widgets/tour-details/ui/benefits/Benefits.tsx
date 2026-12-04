import Image from "next/image";

import { cn } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { Tour } from "@/entities/tour";

import AnimatedArrowDesk from "./AnimatedArrowDesk";
import AnimatedArrowMob from "./AnimatedArrowMob";
import BenefitsList from "./BenefitsList";

type BenefitsProps = {
  tour: Tour;
};

export default function Benefits({ tour }: BenefitsProps) {
  const { benefits } = tour;

  if (!benefits) return null;

  const { image, list } = benefits;

  return (
    <section className="section-spacing">
      <Container className="relative flex flex-col gap-y-10 md:flex-row-reverse md:gap-x-8 xl:gap-x-16">
        {image && <AnimatedArrowMob />}
        {image && <AnimatedArrowDesk />}
        <div className={cn(image ? "md:w-[40.8%]" : "w-full", "md:py-[22px]")}>
          <AnimatedWrapper
            as="h2"
            animation={fadeInAnimation({ y: 30 })}
            className="mb-5 text-24med xl:mb-8 xl:text-40med"
          >
            Переваги туру:
          </AnimatedWrapper>
          <BenefitsList list={list} />
        </div>
        {image && (
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            className="relative h-[234px] w-full overflow-hidden rounded-xl md:h-auto md:w-[48.4%] md:flex-1"
          >
            <picture>
              <source media="(max-width: 767px)" srcSet={image.mobileUrl || image.url} />
              <Image src={image.url} alt={image.alt} fill className="object-cover" />
            </picture>
          </AnimatedWrapper>
        )}
      </Container>
    </section>
  );
}
