import Image from "next/image";

import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";

import imageFourDesk from "../assets/corporate/offers/imageFourDesk.webp";
import imageOneDesk from "../assets/corporate/offers/imageOneDesk.webp";
import imageThreeDesk from "../assets/corporate/offers/imageThreeDesk.webp";
import imageTwoDesk from "../assets/corporate/offers/imageTwoDesk.webp";

export default function OffersListDesk() {
  return (
    <div className="hidden gap-5 md:flex">
      {/* Ліва колонка: велике зображення з круглим червоним блоком */}
      <AnimatedWrapper
        animation={fadeInAnimation({ x: -30, delay: 0.8 })}
        className="relative flex aspect-[360/484] w-[calc(33%-10px)] items-end overflow-hidden rounded-[12px] p-5 lg:p-8"
      >
        <Image
          src={imageOneDesk}
          alt="background"
          fill
          className="absolute top-0 left-0 -z-10 object-cover"
        />
        <p className="max-w-[194px] text-20med text-white xl:text-24med">
          Корпоративні тури та тімбілдинги
        </p>
        <div className="absolute bottom-[-128px] left-[-38px] -z-10 aspect-[1/1] w-[270px] rounded-full bg-main lg:w-[320px]"></div>
      </AnimatedWrapper>

      <div className="flex w-[calc(67%-10px)] flex-col justify-between">
        {/* Правий блок */}
        <AnimatedWrapper
          animation={fadeInAnimation({ x: 30, delay: 1.2 })}
          className="relative flex aspect-[740/194] items-end overflow-hidden rounded-[12px] p-5 lg:p-8"
        >
          <Image
            src={imageTwoDesk}
            alt="background"
            fill
            className="absolute top-0 left-0 -z-10 object-cover"
          />
          <p className="max-w-[332px] text-20med text-white xl:text-24med">
            Участь у виставках та конференціях
          </p>
        </AnimatedWrapper>

        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30, delay: 1.6 })}
          className="flex gap-x-5"
        >
          {/* Нижній середній блок */}
          <div className="relative flex aspect-[360/264] w-[calc(50%-10px)] items-end overflow-hidden rounded-[12px] p-5 lg:p-8">
            <Image
              src={imageFourDesk}
              alt="background"
              fill
              className="absolute top-0 left-0 -z-10 object-cover"
            />
            <p className="max-w-[211px] text-20med text-white xl:text-24med">
              Індивідуальний підхід
            </p>
          </div>

          {/* Нижній правий блок з круглим червоним текстом */}
          <div className="relative aspect-[360/264] w-[calc(50%-10px)] overflow-hidden rounded-[12px] p-5 lg:p-8">
            <Image
              src={imageThreeDesk}
              alt="background"
              fill
              className="absolute top-0 left-0 -z-10 object-cover"
            />
            <div className="absolute top-[-140px] left-[-56px] -z-10 aspect-[1/1] w-[270px] rounded-full bg-main lg:w-[320px]"></div>
            <p className="max-w-[158px] text-20med text-white xl:text-24med">
              Організація ділових подорожей
            </p>
          </div>
        </AnimatedWrapper>
      </div>
    </div>
  );
}
