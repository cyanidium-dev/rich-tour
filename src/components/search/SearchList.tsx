"use client";

import { Suspense } from "react";

import type { TourShortInfo } from "@/entities/tour";
import { TourCard } from "@/entities/tour";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import Loader from "@/components/shared/loader/Loader";
import Pagination from "@/components/shared/pagination/Pagination";
import { useToursItemsPerPage } from "@/hooks/useToursItemsPerPage";

const SECTION_ID = "search-page-search-list";

export default function SearchList({ tours }: { tours: TourShortInfo[] }) {
  if (tours.length === 0) {
    return (
      <p className="mt-[70px] text-center text-16reg">
        Турів за вибраними параметрами не знайдено.
      </p>
    );
  }

  return (
    <Suspense fallback={<Loader />}>
      <div className="mt-[70px] flex flex-col items-center justify-center xl:mt-[82px]">
        <Pagination
          items={tours}
          scrollTargetId={SECTION_ID}
          useItemsPerPage={useToursItemsPerPage}
          className="w-full max-w-[325px] sm:max-w-[440px] md:max-w-[718px] lg:max-w-[974px] xl:max-w-[1120px]"
          renderItems={(currentItems) => (
            <ul id={SECTION_ID} className="flex flex-col flex-wrap gap-5 sm:flex-row sm:flex-wrap">
              {currentItems.map((tour) => (
                <AnimatedWrapper
                  as="li"
                  animation={fadeInAnimation({ y: 30, delay: 0.4 })}
                  key={tour._id}
                  className="max-w-[325px] sm:max-w-[210px] md:max-w-[226px] lg:max-w-[228px] xl:max-w-[265px]"
                >
                  <TourCard tour={tour} />
                </AnimatedWrapper>
              ))}
            </ul>
          )}
        />
      </div>
    </Suspense>
  );
}
