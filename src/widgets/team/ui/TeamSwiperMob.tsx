"use client";

import "swiper/css";
import "swiper/css/navigation";

import { Suspense } from "react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { AnimatedWrapper, carouselClassNames, fadeInAnimation, Loader } from "@/shared/ui";

import type { TeamMember } from "../model/types";
import TeamCard from "./TeamCard";

type TeamSwiperMobProps = {
  teamMembers: TeamMember[];
};

export default function TeamSwiperMob({ teamMembers }: TeamSwiperMobProps) {
  return (
    <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.4 })} className="md:hidden">
      <Suspense fallback={<Loader className="h-[524px] w-full" />}>
        <div className="mt-[148px] md:hidden">
          <Swiper
            slidesPerView={"auto"}
            centeredSlides={true}
            spaceBetween={25}
            navigation={true}
            loop={true}
            speed={1000}
            modules={[Navigation]}
            className={carouselClassNames.root}
          >
            {teamMembers.map((teamMember, idx) => (
              <SwiperSlide
                key={idx}
                className="h-auto! w-[325px]! overflow-hidden rounded-xl shadow-card"
              >
                <TeamCard teamMember={teamMember} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </Suspense>
    </AnimatedWrapper>
  );
}
