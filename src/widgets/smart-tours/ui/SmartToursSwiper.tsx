"use client";

import "swiper/css";
import "swiper/css/navigation";

import { Suspense } from "react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { cn } from "@/shared/lib";
import { AnimatedWrapper, carouselClassNames, fadeInAnimation, Loader } from "@/shared/ui";
import { TourCard, type TourShortInfo } from "@/entities/tour";

export default function SmartToursSwiper({
  toursList,
}: {
  toursList: TourShortInfo[] | null | undefined;
}) {
  if (!toursList || !toursList?.length) {
    return null;
  }

  return (
    <Suspense fallback={<Loader className="h-[406px] w-full xl:h-[486px]" />}>
      <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.4 })}>
        <Swiper
          slidesPerView={"auto"}
          spaceBetween={20}
          navigation={true}
          loop={true}
          speed={1000}
          modules={[Navigation]}
          className={cn(carouselClassNames.root, carouselClassNames.inset)}
        >
          {toursList.map((tour, idx) => (
            <SwiperSlide key={idx} className={carouselClassNames.slide}>
              <TourCard tour={tour} />
            </SwiperSlide>
          ))}
        </Swiper>
      </AnimatedWrapper>
    </Suspense>
  );
}
