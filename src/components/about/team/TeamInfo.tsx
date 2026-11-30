import Image from "next/image";

import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

export default function TeamInfo() {
  return (
    <AnimatedWrapper
      animation={fadeInAnimation({ y: 30 })}
      className="relative overflow-hidden pt-[156px] pb-[156px] md:py-[85px]"
    >
      <Image
        src="/images/about/team/bgImage.webp"
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover"
      />
      <AnimatedWrapper
        animation={fadeInAnimation({ delay: 0.4 })}
        className="absolute top-[116px] left-0 -z-10 h-[calc(100%-232px)] w-full bg-main py-10 md:top-[-131px] md:left-[calc(50%-339px)] md:mx-auto md:size-[677px] md:rounded-full md:py-[85px] xl:top-[-226px] xl:left-[calc(50%-394px)] xl:size-[788px]"
      ></AnimatedWrapper>
      <Container>
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ y: 30, delay: 0.8 })}
          className="mb-6 text-center text-36med text-white xl:text-40med"
        >
          Наша команда
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ y: 30, delay: 1.2 })}
          className="mx-auto max-w-[327px] text-center text-16reg text-white xl:max-w-[516px]"
        >
          Наша команда складається з професіоналів з багаторічним досвідом у сфері туризму, які щиро
          закохані у свою справу. Ми ретельно підбираємо маршрути, щоб ви могли насолоджуватися
          красою природи, культурною спадщиною та незабутніми моментами в кожній поїздці.
        </AnimatedWrapper>
      </Container>
    </AnimatedWrapper>
  );
}
