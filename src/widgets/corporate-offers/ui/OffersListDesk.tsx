import Image from "next/image";

import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";

import { corporateOffers, type OffersSource } from "../model/offers";

export default function OffersListDesk({ offers }: { offers: OffersSource }) {
  const { first, second, third, fourth } = corporateOffers(offers);
  return (
    <div className="hidden gap-5 md:flex">
      {/* Ліва колонка: велике зображення з круглим червоним блоком */}
      <AnimatedWrapper
        animation={fadeInAnimation({ x: -30, delay: 0.8 })}
        className="relative flex aspect-[360/484] w-[calc(33%-10px)] items-end overflow-hidden rounded-xl p-5 lg:p-8"
      >
        <Image
          src={first.image}
          alt="background"
          fill
          className="absolute top-0 left-0 -z-10 object-cover"
        />
        <p className="max-w-[194px] text-20med text-white xl:text-24med">{first.title}</p>
        <div className="absolute bottom-[-128px] left-[-38px] -z-10 aspect-[1/1] w-[270px] rounded-full bg-main lg:w-[320px]"></div>
      </AnimatedWrapper>

      <div className="flex w-[calc(67%-10px)] flex-col justify-between">
        {/* Правий блок */}
        <AnimatedWrapper
          animation={fadeInAnimation({ x: 30, delay: 1.2 })}
          className="relative flex aspect-[740/194] items-end overflow-hidden rounded-xl p-5 lg:p-8"
        >
          <Image
            src={second.image}
            alt="background"
            fill
            className="absolute top-0 left-0 -z-10 object-cover"
          />
          <p className="max-w-[332px] text-20med text-white xl:text-24med">{second.title}</p>
        </AnimatedWrapper>

        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30, delay: 1.6 })}
          className="flex gap-x-5"
        >
          {/* Нижній середній блок */}
          <div className="relative flex aspect-[360/264] w-[calc(50%-10px)] items-end overflow-hidden rounded-xl p-5 lg:p-8">
            <Image
              src={fourth.image}
              alt="background"
              fill
              className="absolute top-0 left-0 -z-10 object-cover"
            />
            <p className="max-w-[211px] text-20med text-white xl:text-24med">{fourth.title}</p>
          </div>

          {/* Нижній правий блок з круглим червоним текстом */}
          <div className="relative aspect-[360/264] w-[calc(50%-10px)] overflow-hidden rounded-xl p-5 lg:p-8">
            <Image
              src={third.image}
              alt="background"
              fill
              className="absolute top-0 left-0 -z-10 object-cover"
            />
            <div className="absolute top-[-140px] left-[-56px] -z-10 aspect-[1/1] w-[270px] rounded-full bg-main lg:w-[320px]"></div>
            <p className="max-w-[158px] text-20med text-white xl:text-24med">{third.title}</p>
          </div>
        </AnimatedWrapper>
      </div>
    </div>
  );
}
