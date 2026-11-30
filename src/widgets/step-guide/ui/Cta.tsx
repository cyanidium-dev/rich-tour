// import Image from "next/image";
import { MainButton } from "@/shared/ui/index";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import { STEP_URL } from "@/constants/constants";

export default function Cta() {
  return (
    <AnimatedWrapper
      animation={fadeInAnimation({ y: 30, delay: 0.4 })}
      className="flex-col justify-between overflow-hidden rounded-[12px] border-main md:flex md:w-[50%]"
    >
      <div className="items-center gap-x-5 px-7 py-7 sm:flex md:flex-col md:items-start md:px-6 lg:px-7">
        <p className="mx-auto mb-[22px] text-center text-24med sm:mx-0 sm:mb-0 sm:text-left md:mb-[22px]">
          Мрієте про ідеальну подорож? Ми допоможемо!
        </p>
        <a href={STEP_URL} target="_blank" rel="noopener noreferrer">
          <MainButton
            variant="ghost red"
            className="mx-auto block h-12 w-[240px] text-14med sm:mx-0 xl:w-[210px]"
          >
            Переглянути тур
          </MainButton>
        </a>
      </div>
    </AnimatedWrapper>
  );
}
