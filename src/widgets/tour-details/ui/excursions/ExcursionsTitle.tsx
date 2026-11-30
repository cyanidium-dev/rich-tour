import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
// import ArrowHeadIcon from "@/components/shared/icons/ArrowHeadIcon";
import ArrowReverseHeadIcon from "@/components/shared/icons/ArrowReverseHeadIcon";

export default function ExcursionsTitle() {
  return (
    <div className="relative flex justify-end">
      <AnimatedWrapper
        animation={fadeInAnimation({ x: 30 })}
        className="absolute top-[6px] right-[220px] flex w-screen justify-end text-black xl:top-5 xl:right-[376px]"
      >
        <ArrowReverseHeadIcon />
        <div className="absolute top-[9.5px] right-[2px] h-[3px] w-full bg-black"></div>
      </AnimatedWrapper>
      <AnimatedWrapper
        as="h2"
        animation={fadeInAnimation({ x: -30 })}
        className="mb-10 text-24med text-black xl:mb-[72px] xl:text-40med"
      >
        Екскурсії туру
      </AnimatedWrapper>
    </div>
  );
}
