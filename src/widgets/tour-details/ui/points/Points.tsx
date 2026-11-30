import Image from "next/image";

import { Container } from "@/shared/ui/index";
import type { Tour } from "@/entities/tour/index";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation, listVariants } from "@/components/shared/animation/animationVariants";
import ArrowHeadIcon from "@/components/shared/icons/ArrowHeadIcon";

import PointItem from "./PointItem";

interface PointsProps {
  tour: Tour;
}

export default function Points({ tour }: PointsProps) {
  const { points } = tour;

  if (!points || !points?.length) return null;

  return (
    <section className="mb-[74px] xl:mb-[145px]">
      <Container>
        <div className="relative flex flex-col items-center gap-y-7 pb-[60px] xl:flex-row xl:items-start xl:gap-x-[46px] xl:pt-2 xl:pb-0">
          <AnimatedWrapper
            animation={fadeInAnimation({ delay: 0.8, duration: 0.4 })}
            className="absolute top-0 left-[calc(50%-1px)] -z-10 h-full w-[2px] bg-gradient-to-b from-main to-black xl:top-[calc(50%+16px)] xl:left-[4px] xl:h-[2px] xl:w-[calc(100%-4px)] xl:bg-gradient-to-r"
          >
            <ArrowHeadIcon className="absolute bottom-[-6.5px] left-[-6px] h-4 -rotate-90 text-black xl:right-[-5px] xl:bottom-[-6px] xl:left-auto xl:rotate-180" />
          </AnimatedWrapper>
          <AnimatedWrapper animation={fadeInAnimation({ x: -30 })} className="xl:mt-2">
            <Image
              src="/images/tour/points/bus.svg"
              alt="bus"
              width="290"
              height="99"
              className="shrink-0"
            />
          </AnimatedWrapper>
          <AnimatedWrapper
            as="ul"
            animation={listVariants({
              staggerChildren: 0.5,
              delayChildren: 0.4,
            })}
            className="flex flex-col items-center gap-y-[90px] xl:mt-[56px] xl:w-[calc(100%-290px)] xl:flex-row xl:items-stretch xl:justify-around"
          >
            {points.map((point, idx) => (
              <PointItem key={idx} point={point} idx={idx} />
            ))}
          </AnimatedWrapper>
        </div>
      </Container>
    </section>
  );
}
