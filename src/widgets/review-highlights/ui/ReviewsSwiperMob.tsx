"use client";

import "swiper/css";
import "swiper/css/navigation";

import { Suspense } from "react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { cn } from "@/shared/lib";
import { AnimatedWrapper, carouselClassNames, fadeInAnimation, Loader } from "@/shared/ui";
import { ReviewCard, type Review } from "@/entities/review";

export default function ReviewsSwiperMob({ items }: { items: Review[] }) {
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
          className={cn(carouselClassNames.root, "pt-4!")}
        >
          {items.map((review, idx) => (
            <SwiperSlide
              key={idx}
              className="h-[185px]! w-[325px]! overflow-hidden rounded-xl shadow-card"
            >
              <ReviewCard review={review} />
            </SwiperSlide>
          ))}
        </Swiper>
      </Suspense>
    </AnimatedWrapper>
  );
}
