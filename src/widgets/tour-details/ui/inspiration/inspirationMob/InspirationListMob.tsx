import Image from "next/image";

import type { InspirationItem } from "@/entities/tour/index";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import AnimatedArrowOneMob from "./AnimatedArrowOneMob";
import AnimatedArrowThreeMob from "./AnimatedArrowThreeMob";
import AnimatedArrowTwoMob from "./AnimatedArrowTwoMob";

interface InspirationListMobProps {
  inspiration: InspirationItem[];
}

export default function InspirationListMob({ inspiration }: InspirationListMobProps) {
  if (!inspiration || !inspiration.length) return null;

  return (
    <div className="mb-[42px] text-14semi text-white md:text-20semi lg:hidden xl:mb-16">
      {/* Перший рядок */}
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30 })}
        className="flex items-center justify-center"
      >
        <div className="relative h-[422px] w-1/2">
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[0]?.images?.[0] && (
            <Image
              src={inspiration[0].images[0].mobileUrl || inspiration[0].images[0].url}
              alt={inspiration[0].images[0].alt || "Tour image"}
              fill
              className="object-cover object-left"
            />
          )}
        </div>
        <div className="relative h-[422px] w-1/2">
          <AnimatedArrowOneMob />
          <p className="h-[296px] bg-main p-[26px]">{inspiration[1]?.text}</p>
          <p className="flex h-[126px] items-end bg-black p-[26px]">{inspiration[0]?.text}</p>
        </div>
      </AnimatedWrapper>
      {/* Другий рядок */}
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30 })}
        className="flex items-center justify-center"
      >
        <div className="relative flex h-[366px] w-1/2 items-end bg-black p-[26px]">
          {inspiration[2]?.text}
          <AnimatedArrowTwoMob />
        </div>
        <div className="h-[366px] w-1/2">
          <div className="relative h-[187px]">
            <div className="absolute inset-0 z-10 bg-inspiration"></div>
            {inspiration[2]?.images?.[1] && (
              <Image
                src={inspiration[2].images[1].mobileUrl || inspiration[2].images[1].url}
                alt={inspiration[2].images[1].alt || "Tour image"}
                fill
                className="object-cover object-left"
              />
            )}
          </div>
          <div className="relative h-[179px]">
            <div className="absolute inset-0 z-10 bg-inspiration"></div>
            {inspiration[2]?.images?.[0] && (
              <Image
                src={inspiration[2].images[0].mobileUrl || inspiration[2].images[0].url}
                alt={inspiration[2].images[0].alt || "Tour image"}
                fill
                className="object-cover object-left"
              />
            )}
          </div>
        </div>
      </AnimatedWrapper>
      {/* Третій рядок */}
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30 })}
        className="flex items-center justify-center"
      >
        <div className="relative h-[268px] w-1/2">
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[4]?.images?.[0] && (
            <Image
              src={inspiration[4].images[0].mobileUrl || inspiration[4].images[0].url}
              alt={inspiration[4].images[0].alt || "Tour image"}
              fill
              className="object-cover"
            />
          )}
        </div>
        <div className="flex h-[268px] w-1/2 items-end bg-main p-[26px]">
          {inspiration[3]?.text}
        </div>
      </AnimatedWrapper>
      {/* Четвертий рядок */}
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30 })}
        className="flex h-[133px] items-end bg-black p-[26px]"
      >
        <p className="max-w-[40%]">{inspiration[4]?.text}</p>
      </AnimatedWrapper>
      {/* П'ятий рядок */}
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30 })}
        className="flex items-center justify-center"
      >
        <div className="flex h-[244px] w-1/2 items-end bg-main p-[26px]">
          {inspiration[5]?.text}
        </div>
        <div className="relative h-[244px] w-1/2">
          <AnimatedArrowThreeMob />
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[6]?.images?.[0] && (
            <Image
              src={inspiration[6].images[0].mobileUrl || inspiration[6].images[0].url}
              alt={inspiration[6].images[0].alt || "Tour image"}
              fill
              className="object-cover"
            />
          )}
        </div>
      </AnimatedWrapper>
      {/* Шостий рядок */}
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30 })}
        className="flex h-[133px] items-end justify-end bg-black p-[26px] text-right"
      >
        <p className="max-w-[40%]">{inspiration[6]?.text}</p>
      </AnimatedWrapper>
    </div>
  );
}
