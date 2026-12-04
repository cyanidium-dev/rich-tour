"use client";

import "swiper/css";
import "swiper/css/navigation";

import { Suspense } from "react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { cn } from "@/shared/lib";
import { AnimatedWrapper, carouselClassNames, fadeInAnimation, Loader } from "@/shared/ui";
import type { TourShortInfo } from "@/entities/tour";
import { TourCard } from "@/entities/tour";

export default function PromotionSwiperMob({ tours }: { tours: TourShortInfo[] }) {
  if (!tours.length) {
    return null;
  }

  return (
    <Suspense fallback={<Loader className="h-[406px] w-full md:hidden" />}>
      <AnimatedWrapper animation={fadeInAnimation({ y: 30 })} className="md:hidden">
        <Swiper
          slidesPerView={"auto"}
          spaceBetween={20}
          navigation={true}
          loop={true}
          speed={1000}
          modules={[Navigation]}
          className={cn(carouselClassNames.root, carouselClassNames.inset)}
        >
          {tours.map((tour) => (
            <SwiperSlide key={tour._id} className={carouselClassNames.slide}>
              <TourCard tour={tour} />
            </SwiperSlide>
          ))}
        </Swiper>
      </AnimatedWrapper>
    </Suspense>
  );
}
