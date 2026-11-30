import Image from "next/image";

import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import AnimatedArrowDesk from "./AnimatedArrowDesk";
import AnimatedArrowMob from "./AnimatedArrowMob";

export default function Hero() {
  return (
    <section className="relative mb-[148px] overflow-hidden text-white xl:mb-[180px]">
      <Image
        src="/images/about/hero/bgImage.webp"
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover object-left"
      />
      <Container className="relative pt-[128px] pb-[46px] xl:pt-[156px] xl:pb-[73px]">
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ x: -30 })}
          className="mb-[255px] text-center text-40med uppercase xl:mb-[212px] xl:text-48med"
        >
          Про нас
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ x: 30, delay: 0.4 })}
          className="mx-auto max-w-[283px] text-center text-14reg sm:max-w-[430px] xl:text-16reg"
        >
          Ласкаво просимо до нашого туристичного оператора! Ми спеціалізуємося на розробці та
          реалізації автобусних турів, створюючи унікальні подорожі, які запам&apos;ятаються вам на
          все життя.
        </AnimatedWrapper>
        <AnimatedArrowMob />
        <AnimatedArrowDesk />
      </Container>
    </section>
  );
}
