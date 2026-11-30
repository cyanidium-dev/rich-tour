import Image from "next/image";
import Link from "next/link";

import { tourImageUrl } from "@/entities/tour";
import AnimatedListItem from "@/components/shared/animation/AnimatedListItem";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { listVariants } from "@/components/shared/animation/animationVariants";

import type { HomeTourCategory } from "../model/types";

export default function ToursListMob({ categories }: { categories: HomeTourCategory[] }) {
  return (
    <AnimatedWrapper
      as="ul"
      animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
      className="flex flex-col gap-5 text-28med text-white md:hidden"
    >
      {categories[0] && (
        <AnimatedListItem>
          <Link
            href={`/tours?category=${categories[0].title}&page=1`}
            className="relative flex aspect-[325/178] items-end overflow-hidden rounded-[12px] px-[18px] py-5"
          >
            <Image
              src={tourImageUrl(categories[0].image, "mobile") || ""}
              alt="background"
              width={650}
              height={356}
              className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
            />
            <p className="max-w-[162px] text-24med">{categories[0].title}</p>
            <div className="absolute bottom-[-190px] left-[-92px] -z-10 aspect-[1/1] w-[320px] rounded-full bg-main"></div>
          </Link>
        </AnimatedListItem>
      )}
      {categories[1] && (
        <AnimatedListItem>
          <Link
            href={`/tours?category=${categories[1].title}&page=1`}
            className="relative flex aspect-[325/178] items-end justify-end overflow-hidden rounded-[12px] px-[18px] py-5"
          >
            <Image
              src={tourImageUrl(categories[1].image, "mobile") || ""}
              alt="background"
              width={650}
              height={356}
              className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
            />
            <p className="max-w-[164px] text-right text-24med">{categories[1].title}</p>
          </Link>
        </AnimatedListItem>
      )}
      {categories[2] && (
        <AnimatedListItem>
          <Link
            href={`/tours?category=${categories[2].title}&page=1`}
            className="relative block aspect-[325/178] overflow-hidden rounded-[12px] px-[18px] py-5"
          >
            <Image
              src={tourImageUrl(categories[2].image, "mobile") || ""}
              alt="background"
              width={650}
              height={356}
              className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
            />
            <p className="max-w-[143px] text-24med">{categories[2].title}</p>
          </Link>
        </AnimatedListItem>
      )}
      {categories[3] && (
        <AnimatedListItem>
          <Link
            href={`/tours?category=${categories[3].title}&page=1`}
            className="relative block aspect-[325/178] overflow-hidden rounded-[12px] px-[18px] py-5"
          >
            <Image
              src={tourImageUrl(categories[3].image, "mobile") || ""}
              alt="background"
              width={650}
              height={356}
              className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
            />
            <p className="max-w-[143px] text-24med">{categories[3].title}</p>
            <div className="absolute top-[-186px] left-[-110px] -z-10 aspect-[1/1] w-[320px] rounded-full bg-main"></div>
          </Link>
        </AnimatedListItem>
      )}
      {categories[4] && (
        <AnimatedListItem>
          <Link
            href={`/tours?category=${categories[4].title}&page=1`}
            className="relative flex aspect-[325/178] items-end overflow-hidden rounded-[12px] px-[18px] py-5"
          >
            <Image
              src={tourImageUrl(categories[4].image, "mobile") || ""}
              alt="background"
              width={650}
              height={356}
              className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
            />
            <p className="max-w-[261px] text-24med">{categories[4].title}</p>
          </Link>
        </AnimatedListItem>
      )}
    </AnimatedWrapper>
  );
}
