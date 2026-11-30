import Image from "next/image";

import AnimatedListItem from "@/components/shared/animation/AnimatedListItem";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { listVariants } from "@/components/shared/animation/animationVariants";

export default function OffersListMob() {
  return (
    <AnimatedWrapper
      as="ul"
      animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
      className="flex flex-col gap-y-5 text-20med text-white md:hidden xl:text-24med"
    >
      <AnimatedListItem className="relative flex h-[448px] w-full items-end overflow-hidden rounded-[12px] p-[26px]">
        <Image
          src="/images/corporate/offers/imageOneMob.webp"
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute bottom-[-162px] left-[-50px] -z-10 aspect-[1/1] w-[320px] rounded-full bg-main"></div>
        <p className="max-w-[194px]">Корпоративні тури та тимбілдинги</p>
      </AnimatedListItem>
      <AnimatedListItem className="relative flex h-[194px] w-full items-end overflow-hidden rounded-[12px] p-[26px]">
        <Image
          src="/images/corporate/offers/imageTwoMob.webp"
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <p className="max-w-[200px]">Участь у виставках та конференціях</p>
      </AnimatedListItem>
      <AnimatedListItem className="relative h-[264px] w-full overflow-hidden rounded-[12px] p-[26px]">
        <Image
          src="/images/corporate/offers/imageThreeMob.webp"
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute top-[-168px] left-[-76px] -z-10 aspect-[1/1] w-[320px] rounded-full bg-main"></div>
        <p className="max-w-[158px]">Організація ділових подорожей</p>
      </AnimatedListItem>
      <AnimatedListItem className="relative flex h-[264px] w-full items-end overflow-hidden rounded-[12px] p-[26px]">
        <Image
          src="/images/corporate/offers/imageFourMob.webp"
          alt="background"
          fill
          sizes="100vw"
          className="absolute top-0 left-0 -z-20 h-full w-full object-cover"
        />
        <p className="max-w-[167px]">Індивідуальний підхід</p>
      </AnimatedListItem>
    </AnimatedWrapper>
  );
}
