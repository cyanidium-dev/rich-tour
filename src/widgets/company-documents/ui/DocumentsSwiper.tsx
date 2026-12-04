"use client";

import type { Document } from "../model/types";

import "swiper/css";
import "swiper/css/navigation";

import { Suspense } from "react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { AnimatedWrapper, carouselClassNames, fadeInAnimation, Loader } from "@/shared/ui";

import DocumentCard from "./DocumentCard";

export default function DocumentsSwiper({ items }: { items: Document[] }) {
  return (
    <Suspense fallback={<Loader className="h-[451px] w-full xl:h-[455px]" />}>
      <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.8 })}>
        <Swiper
          slidesPerView={"auto"}
          centeredSlides
          breakpoints={{
            0: {
              spaceBetween: 55,
              centeredSlides: true,
            },
            640: {
              spaceBetween: 55,
              centeredSlides: false,
            },
            768: {
              spaceBetween: 20,
              centeredSlides: false,
            },
            1024: { spaceBetween: 55, centeredSlides: false },
            1280: {
              spaceBetween: 20,
              centeredSlides: false,
            },
          }}
          navigation={true}
          loop={true}
          speed={1000}
          modules={[Navigation]}
          className={carouselClassNames.root}
        >
          {items.map((document, idx) => (
            <SwiperSlide key={idx} className="h-[377px]! w-[265px]! overflow-hidden shadow-card">
              <DocumentCard document={document} />
            </SwiperSlide>
          ))}
        </Swiper>
      </AnimatedWrapper>
    </Suspense>
  );
}
