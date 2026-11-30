import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";

import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import { Container } from "@/shared/ui/index";
import { tourImageUrl } from "@/entities/tour";
import { mainTourCategoriesQuery } from "@/entities/tour/server";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
// import { unstable_noStore as noStore } from 'next/cache';

import { fadeInAnimation, listVariants } from "@/components/shared/animation/animationVariants";

import type { HomeTourCategory } from "../model/types";
import AnimatedArrowDesk from "./AnimatedArrowDesk";
import AnimatedArrowMob from "./AnimatedArrowMob";
import ToursListMob from "./ToursListMob";

export default async function Tours() {
  await connection();
  // noStore();
  const mainTourCategories = await client.fetch<HomeTourCategory[] | null>(
    mainTourCategoriesQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tourCategories]),
  );
  if (!mainTourCategories || !mainTourCategories?.length) {
    return null;
  }

  return (
    <section className="mb-[148px] xl:mb-[180px]">
      <Container className="relative gap-x-5 md:flex">
        <AnimatedArrowDesk />
        <AnimatedArrowMob />
        <div className="mb-10 min-h-full flex-col justify-between md:mb-0 md:flex md:w-[calc(66.7%+13.3px)]">
          <div className="flex-row-reverse justify-between md:flex">
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30 })}
              className="md:w-[calc(50%-10px)]"
            >
              <h2 className="mb-[14px] text-36med md:mb-[10px] xl:text-48med">Наші тури</h2>
              <p className="mb-[23px] max-w-[198px] text-14med md:mb-0 xl:text-16med">
                Мрієте про незабутню подорож?
              </p>
            </AnimatedWrapper>
            <AnimatedWrapper
              as="p"
              animation={fadeInAnimation({ y: 30 })}
              className="md:w-[calc(50%-10px)] md:max-w-[265px] md:text-12light lg:mt-[9px] lg:text-14light xl:text-16light"
            >
              Ми створили тури для кожного, хто прагне відкрити світ: від романтичних прогулянок до
              захопливих пригод. Обирайте напрямок та вирушайте в подорож мрії!
            </AnimatedWrapper>
          </div>
          <AnimatedWrapper
            as="ul"
            animation={listVariants({
              staggerChildren: 0.5,
              delayChildren: 0.8,
            })}
            className="hidden gap-x-5 text-white md:flex"
          >
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30, delay: 0.4 })}
              className="flex flex-col gap-y-5 md:w-[calc(50%-10px)]"
            >
              {mainTourCategories[0] && (
                <Link href={`/tours?category=${mainTourCategories[0].title}&page=1`}>
                  <div className="relative flex aspect-[360/178] items-end overflow-hidden rounded-[12px] px-[18px] py-5">
                    <Image
                      src={tourImageUrl(mainTourCategories[0].image, "wide") || ""}
                      alt="background"
                      width={720}
                      height={356}
                      className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
                    />
                    <p className="max-w-[62.2%] text-28med lg:text-28med">
                      {mainTourCategories[0].title}
                    </p>
                    <div className="absolute bottom-[-230px] left-[-142px] -z-10 aspect-[1.15/1] w-[360px] rounded-full bg-main lg:bottom-[-190px] lg:left-[-92px]" />
                  </div>
                </Link>
              )}
              {mainTourCategories[1] && (
                <Link href={`/tours?category=${mainTourCategories[1].title}&page=1`}>
                  <div className="relative flex aspect-[360/201] items-end justify-end overflow-hidden rounded-[12px] px-[18px] py-5">
                    <Image
                      src={tourImageUrl(mainTourCategories[1].image, "medium") || ""}
                      alt="background"
                      width={720}
                      height={402}
                      className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
                    />
                    <p className="max-w-[76.2%] text-right text-20med lg:text-28med">
                      {mainTourCategories[1].title}
                    </p>
                    <div className="absolute right-[-142px] bottom-[-230px] -z-10 aspect-[1.1/1] w-[340px] rounded-full bg-main lg:right-[-92px] lg:bottom-[-190px]" />
                  </div>
                </Link>
              )}
            </AnimatedWrapper>
            {mainTourCategories[2] && (
              <AnimatedWrapper
                animation={fadeInAnimation({ y: 30, delay: 0.8 })}
                className="relative aspect-[360/399] overflow-hidden rounded-[12px] px-[18px] py-5 md:w-[calc(50%-10px)]"
              >
                <Link href={`/tours?category=${mainTourCategories[2].title}&page=1`}>
                  <Image
                    src={tourImageUrl(mainTourCategories[2].image, "portrait") || ""}
                    alt="background"
                    width={720}
                    height={798}
                    className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
                  />
                  <p className="max-w-[69.2%] text-20med lg:text-28med xl:max-w-[203px]">
                    {mainTourCategories[2].title}
                  </p>
                </Link>
              </AnimatedWrapper>
            )}
          </AnimatedWrapper>
        </div>
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30, delay: 1.2 })}
          className="hidden w-[calc(33.3%-13.3px)] flex-col gap-y-5 text-white md:flex"
        >
          {mainTourCategories[3] && (
            <Link href={`/tours?category=${mainTourCategories[3].title}&page=1`}>
              <div className="relative flex aspect-[360/399] items-end overflow-hidden rounded-[12px] px-[18px] py-5">
                <Image
                  src={tourImageUrl(mainTourCategories[3].image, "portrait") || ""}
                  alt="background"
                  width={720}
                  height={798}
                  className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
                />
                <p className="text-20med lg:text-28med">{mainTourCategories[3].title}</p>
              </div>
            </Link>
          )}
          {mainTourCategories[4] && (
            <Link href={`/tours?category=${mainTourCategories[4].title}&page=1`}>
              <div className="relative aspect-[360/165] overflow-hidden rounded-[12px] px-[18px] py-5">
                <Image
                  src={tourImageUrl(mainTourCategories[4].image, "banner") || ""}
                  alt="background"
                  width={720}
                  height={330}
                  className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
                />
                <p className="max-w-[62%] text-20med lg:text-28med">
                  {mainTourCategories[4].title}
                </p>
                <div className="absolute top-[-232px] left-[-150px] -z-10 aspect-[1.15/1] w-[380px] rounded-full bg-main lg:top-[-212px] lg:left-[-110px]"></div>
              </div>
            </Link>
          )}
        </AnimatedWrapper>
        <ToursListMob categories={mainTourCategories} />
      </Container>
    </section>
  );
}
