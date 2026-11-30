import Image from "next/image";

import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

export default function NewHorizons() {
  return (
    <AnimatedWrapper
      animation={fadeInAnimation({ y: 30 })}
      className="relative overflow-hidden rounded-[12px] text-white md:w-[50%]"
    >
      <Image
        src="/images/home/step/newHorizons.webp"
        alt="background"
        width={1290}
        height={768}
        className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
      />
      <div className="px-8 py-[44px] xl:px-10">
        <h3 className="mb-[201px] text-center text-32med sm:text-left xl:mb-[189px]">
          Нові горизонти
        </h3>
        <p className="mx-auto max-w-[266px] text-center text-14reg sm:mx-0 sm:text-left">
          Вирушайте у подорож до Швейцарії – країни неймовірних пейзажів, бездоганного сервісу та
          справжнього затишку!
        </p>
      </div>
    </AnimatedWrapper>
  );
}
