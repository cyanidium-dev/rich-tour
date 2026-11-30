import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import ArrowHeadIcon from "@/components/shared/icons/ArrowHeadIcon";

export default function PromotionTitle() {
  return (
    <div className="relative flex">
      <AnimatedWrapper
        as="h2"
        animation={fadeInAnimation({ x: -30 })}
        className="mb-[35px] max-w-[210px] text-36med text-main md:max-w-full xl:mb-[60px] xl:text-48med"
      >
        Акційні пропозиції
      </AnimatedWrapper>
      <AnimatedWrapper
        animation={fadeInAnimation({ x: 30 })}
        className="absolute top-3 left-[180px] flex w-screen text-black md:left-[435px] xl:top-5 xl:left-[566px]"
      >
        <ArrowHeadIcon />
        <div className="absolute top-[9.5px] left-[2px] h-[3px] w-full bg-black"></div>
      </AnimatedWrapper>
    </div>
  );
}
