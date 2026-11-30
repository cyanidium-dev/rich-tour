import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import ArrowHeadIcon from "@/components/shared/icons/ArrowHeadIcon";

export default function ProgramTitle() {
  return (
    <div className="relative flex">
      <AnimatedWrapper
        as="h2"
        animation={fadeInAnimation({ x: -30 })}
        className="mb-10 text-24med text-black xl:mb-[72px] xl:text-40med"
      >
        Програма туру
      </AnimatedWrapper>
      <AnimatedWrapper
        animation={fadeInAnimation({ x: 30 })}
        className="absolute top-[6px] left-[220px] flex w-screen text-black xl:top-5 xl:left-[376px]"
      >
        <ArrowHeadIcon />
        <div className="absolute top-[9.5px] left-[2px] h-[3px] w-full bg-black"></div>
      </AnimatedWrapper>
    </div>
  );
}
