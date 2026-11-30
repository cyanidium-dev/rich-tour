"use client";

import "swiper/css";
import "swiper/css/navigation";

import { Suspense } from "react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { ReviewCard, type Review } from "@/entities/review";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
// import { reviewsList } from "./mockedData";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import Loader from "@/components/shared/loader/Loader";

export default function ReviewsSwiperMob({ items }: { items: Review[] }) {
  // if (!reviewsList || !reviewsList.length) {
  //   return null;
  // }

  return (
    <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.4 })} className="mt-9 lg:hidden">
      <Suspense fallback={<Loader className="h-[275px] w-full" />}>
        <Swiper
          slidesPerView={"auto"}
          centeredSlides={true}
          spaceBetween={20}
          navigation={true}
          loop={true}
          speed={1000}
          modules={[Navigation]}
          className="reviews"
        >
          {items.map((review, idx) => (
            <SwiperSlide key={idx}>
              <ReviewCard review={review} />
            </SwiperSlide>
          ))}
        </Swiper>
      </Suspense>
    </AnimatedWrapper>
  );
}
