"use client";

import "swiper/css";
import "swiper/css/navigation";

import { Suspense } from "react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import type { TourShortInfo } from "@/entities/tour/index";
import { TourCard } from "@/entities/tour/index";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import Loader from "@/components/shared/loader/Loader";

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
        >
          {tours.map((tour) => (
            <SwiperSlide key={tour._id}>
              <TourCard tour={tour} />
            </SwiperSlide>
          ))}
        </Swiper>
      </AnimatedWrapper>
    </Suspense>
  );
}
