import Image from "next/image";

import { AnimatedListItem, AnimatedWrapper, listVariants } from "@/shared/ui";

import { corporateOffers, type OffersSource } from "../model/offers";

export default function OffersListMob({ offers }: { offers: OffersSource }) {
  const { first, second, third, fourth } = corporateOffers(offers);
  return (
    <AnimatedWrapper
      as="ul"
      animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
      className="flex flex-col gap-y-5 text-20med text-white md:hidden xl:text-24med"
    >
      <AnimatedListItem className="relative flex h-[448px] w-full items-end overflow-hidden rounded-xl p-[26px]">
        <Image
          src={first.imageMobile}
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute bottom-[-162px] left-[-50px] -z-10 aspect-[1/1] w-[320px] rounded-full bg-main"></div>
        <p className="max-w-[194px]">{first.title}</p>
      </AnimatedListItem>
      <AnimatedListItem className="relative flex h-[194px] w-full items-end overflow-hidden rounded-xl p-[26px]">
        <Image
          src={second.imageMobile}
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <p className="max-w-[200px]">{second.title}</p>
      </AnimatedListItem>
      <AnimatedListItem className="relative h-[264px] w-full overflow-hidden rounded-xl p-[26px]">
        <Image
          src={third.imageMobile}
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute top-[-168px] left-[-76px] -z-10 aspect-[1/1] w-[320px] rounded-full bg-main"></div>
        <p className="max-w-[158px]">{third.title}</p>
      </AnimatedListItem>
      <AnimatedListItem className="relative flex h-[264px] w-full items-end overflow-hidden rounded-xl p-[26px]">
        <Image
          src={fourth.imageMobile}
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <p className="max-w-[167px]">{fourth.title}</p>
      </AnimatedListItem>
    </AnimatedWrapper>
  );
}
