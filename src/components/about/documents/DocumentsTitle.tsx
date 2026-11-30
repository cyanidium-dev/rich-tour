import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import ArrowHeadIcon from "@/components/shared/icons/ArrowHeadIcon";

export default function DocumentsTitle() {
  return (
    <div className="mb-[54px] flex w-screen items-center justify-center gap-x-5 text-white md:gap-x-10 xl:mb-12">
      <AnimatedWrapper
        animation={fadeInAnimation({ x: -30, delay: 0.8 })}
        className="relative h-[3px] w-[calc(50%-42px)] bg-white md:w-[calc(50%-62px)] xl:w-[calc(50%-65px)]"
      >
        <ArrowHeadIcon className="absolute top-[-10px] right-[-4px] rotate-180" />
      </AnimatedWrapper>
      <AnimatedWrapper
        as="h2"
        animation={fadeInAnimation({ y: 30 })}
        className="text-36med xl:text-40med"
      >
        Документи
      </AnimatedWrapper>
      <AnimatedWrapper
        animation={fadeInAnimation({ x: 30, delay: 0.8 })}
        className="relative h-[3px] w-[calc(50%-42px)] bg-white md:w-[calc(50%-62px)] xl:w-[calc(50%-65px)]"
      >
        <ArrowHeadIcon className="absolute top-[-10px] left-[-4px]" />
      </AnimatedWrapper>
    </div>
  );
}
