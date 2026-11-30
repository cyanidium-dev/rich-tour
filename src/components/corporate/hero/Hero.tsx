import Image from "next/image";

import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import AnimatedArrow from "./AnimatedArrow";

export default function Hero() {
  return (
    <section className="relative mb-[148px] overflow-hidden xl:mb-[180px]">
      <Image
        src="/images/corporate/hero/bgImage.webp"
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover object-left"
      />
      <Container className="relative pt-[128px] pb-[46px] text-white xl:pt-[74px] xl:pb-[75px]">
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ x: -30 })}
          className="mx-auto mb-[192px] max-w-[334px] text-center text-32med uppercase xl:mb-[233px] xl:max-w-[513px] xl:text-40med"
        >
          Корпоративне обслуговування
        </AnimatedWrapper>
        <AnimatedWrapper
          animation={fadeInAnimation({ x: 30, delay: 0.6 })}
          as="p"
          className="mx-auto max-w-[303px] text-center text-14reg md:max-w-[476px] xl:text-16reg"
        >
          Ваш бізнес заслуговує найкращих рішень, коли йдеться про подорожі. Наша команда
          професіоналів готова забезпечити повний спектр послуг для корпоративних клієнтів,
          створюючи комфорт і зручність на кожному етапі організації ваших ділових та мотиваційних
          поїздок.
        </AnimatedWrapper>
        <AnimatedArrow />
      </Container>
    </section>
  );
}
