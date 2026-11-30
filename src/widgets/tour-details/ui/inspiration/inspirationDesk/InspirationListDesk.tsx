import Image from "next/image";

import type { InspirationItem } from "@/entities/tour/index";
import AnimatedListItem from "@/components/shared/animation/AnimatedListItem";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { listVariants } from "@/components/shared/animation/animationVariants";

import AnimatedArrowOneDesk from "./AnimatedArrowOneDesk";
import AnimatedArrowThreeDesk from "./AnimatedArrowThreeDesk";
import AnimatedArrowTwoDesk from "./AnimatedArrowTwoDesk";

interface InspirationListDeskProps {
  inspiration: InspirationItem[];
}

export default function InspirationListDesk({ inspiration }: InspirationListDeskProps) {
  return (
    <AnimatedWrapper
      as="ul"
      animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
      className="mb-[42px] hidden h-[554px] text-12semi text-white lg:flex xl:mb-16 xl:text-14semi"
    >
      {/* Перший стовпчик */}
      <AnimatedListItem className="w-[14.29%]">
        <div className="relative h-[422px]">
          <AnimatedArrowOneDesk />
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[0]?.images?.[0] && (
            <Image
              src={inspiration[0].images[0].url}
              alt={inspiration[0].images[0].alt || "Tour image"}
              fill
              className="object-cover object-left"
            />
          )}
        </div>
        <p className="flex h-[132px] items-end bg-black px-4 py-8 xl:px-5">
          {inspiration[0]?.text}
        </p>
      </AnimatedListItem>
      {/* Другий стовпчик */}
      <AnimatedListItem className="w-[14.29%] bg-main px-4 py-8 xl:px-7">
        {inspiration[1]?.text}
      </AnimatedListItem>
      {/* Третій стовпчик */}
      <AnimatedListItem className="w-[14.29%]">
        <div className="relative h-[220px]">
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[2]?.images?.[0] && (
            <Image
              src={inspiration[2].images[0].url}
              alt={inspiration[2].images[0].alt || "Tour image"}
              fill
              className="object-cover object-left"
            />
          )}
        </div>
        <p className="flex h-[115px] items-end bg-black px-4 py-8 xl:px-7">
          {inspiration[2]?.text}
        </p>
        <div className="relative h-[219px]">
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[2]?.images?.[1] && (
            <Image
              src={inspiration[2].images[1].url}
              alt={inspiration[2].images[1].alt || "Tour image"}
              fill
              className="object-cover object-left"
            />
          )}
        </div>
      </AnimatedListItem>
      {/* Четвертий стовпчик */}
      <AnimatedListItem className="relative flex w-[14.29%] items-end bg-main px-4 py-8 xl:px-7">
        <AnimatedArrowTwoDesk />
        {inspiration[3]?.text}
      </AnimatedListItem>
      {/* П'ятий стовпчик */}
      <AnimatedListItem className="w-[14.29%]">
        <div className="relative h-[115px] bg-black px-4 py-8 xl:px-6">
          <p className="max-w-[96%]">{inspiration[4]?.text}</p>
        </div>
        <div className="relative h-[439px]">
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[4]?.images?.[0] && (
            <Image
              src={inspiration[4].images[0].url}
              alt={inspiration[4].images[0].alt || "Tour image"}
              fill
              className="object-cover"
            />
          )}
        </div>
      </AnimatedListItem>
      {/* Шостий стовпчик */}
      <AnimatedListItem className="relative flex w-[14.29%] items-center bg-main px-4 py-8 xl:px-7">
        <AnimatedArrowThreeDesk />
        {inspiration[5]?.text}
      </AnimatedListItem>
      {/* Сьомийй стовпчик */}
      <AnimatedListItem className="w-[14.29%]">
        <div className="relative h-[433px]">
          <div className="absolute inset-0 z-10 bg-inspiration"></div>
          {inspiration[6]?.images?.[0] && (
            <Image
              src={inspiration[6].images[0].url}
              alt={inspiration[6].images[0].alt || "Tour image"}
              fill
              className="object-cover"
            />
          )}
        </div>
        <p className="flex h-[121px] items-end bg-black px-4 py-8 xl:px-7">
          {inspiration[6]?.text}
        </p>
      </AnimatedListItem>
    </AnimatedWrapper>
  );
}
