import Image from "next/image";
import Link from "next/link";

import { getDayWord } from "@/shared/lib";
import { SecondaryButton } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import { tourImageUrl } from "../model/tourImageUrl";
import type { TourShortInfo } from "../model/types";

interface TourCardProps {
  tour: TourShortInfo;
}

export default function TourCard({ tour }: TourCardProps) {
  const { title, description, image, duration, slug, category, isOnPromo, earlyBooking } = tour;

  const showPromotion = isOnPromo || category?.value === "promotion";

  return (
    <Link
      href={`/tours/${slug.current}`}
      className="relative block min-h-full overflow-hidden rounded-[12px] shadow-card"
    >
      <div className="absolute top-0 left-0 -z-10 aspect-[210/129] w-full xl:aspect-[265/170]">
        <div className="absolute top-5 left-4 z-10 flex flex-col items-start gap-2 xl:top-[18px] xl:right-[18px] xl:left-auto xl:items-end">
          {[
            ...(showPromotion ? ["Акція!"] : []),
            ...(earlyBooking ? ["Раннє бронювання"] : []),
          ].map((label) => (
            <AnimatedWrapper
              key={label}
              animation={fadeInAnimation({ scale: 0.9, delay: 0.4 })}
              className="bg-opacity-[66%] flex h-9 min-w-[96px] items-center justify-center rounded-full bg-main px-4 text-12med text-white"
            >
              {label}
            </AnimatedWrapper>
          ))}
        </div>
        <picture>
          <source media="(max-width: 1279px)" srcSet={tourImageUrl(image, "cardMobile")} />
          <Image
            src={tourImageUrl(image, "cardDesktop") || ""}
            alt={title}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
          />
        </picture>
      </div>
      <div className="mt-[105px] rounded-[12px] bg-white px-4 py-7 xl:mt-[139px] xl:py-[30px]">
        <h3 className="mb-[19px] line-clamp-1 text-16semi xl:text-20semi">{title}</h3>
        <p className="mb-[14px] line-clamp-5 min-h-[74px] text-12light xl:mb-[22px]">
          {description}
        </p>
        <p className="mb-[14px] text-12semi xl:mb-[22px] xl:text-14semi">
          {duration}&nbsp;{getDayWord(duration)}
        </p>
        <SecondaryButton>Детальніше</SecondaryButton>
      </div>
    </Link>
  );
}
