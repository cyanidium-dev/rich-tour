import Image from "next/image";

import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import AnimatedArrowDesk from "./AnimatedArrowDesk";
import AnimatedArrowMob from "./AnimatedArrowMob";
import { mission } from "./mockedData";

export default function Mission() {
  if (!mission) {
    return null;
  }

  const { title, description, content } = mission;
  const { partOne, partTwo } = content;

  return (
    <section className="mb-[148px] xl:mb-[180px]">
      <Container className="relative">
        <AnimatedArrowMob />
        <AnimatedArrowDesk />
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ x: -30 })}
          className="mb-4 text-center text-36med xl:text-40med"
        >
          {title}
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ x: 30 })}
          className="mx-auto mb-[60px] max-w-[301px] text-center text-16reg xl:mb-16 xl:max-w-[353px] xl:text-18reg"
        >
          {description}
        </AnimatedWrapper>
        <div className="flex flex-col gap-x-5 gap-y-12 md:flex-row">
          <div className="md:w-[45%] xl:w-[40.6%]">
            <AnimatedWrapper
              as="p"
              animation={fadeInAnimation({ x: -30, delay: 0.4 })}
              className="mb-8"
            >
              {partOne?.text}
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ x: -30, delay: 0.4 })}
              className="relative h-[184px] w-full overflow-hidden rounded-[12px]"
            >
              <Image
                src={partOne?.image?.url}
                alt={partOne?.image?.alt}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </AnimatedWrapper>
          </div>
          <div className="flex flex-col gap-y-8 md:w-[53.2%] md:flex-col-reverse xl:w-[57.6%]">
            <AnimatedWrapper
              as="p"
              animation={fadeInAnimation({ x: 30, delay: 0.4 })}
              className="lg:max-w-[478px]"
            >
              {partTwo?.text}
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ x: 30, delay: 0.4 })}
              className="relative h-[222px] w-full overflow-hidden rounded-[12px]"
            >
              <Image
                src={partTwo?.image?.url}
                alt={partTwo?.image?.alt}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-right md:object-[center_22%]"
              />
            </AnimatedWrapper>
          </div>
        </div>
      </Container>
    </section>
  );
}
