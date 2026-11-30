import Image from "next/image";

import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

export default function Hero() {
  return (
    <section className="relative mb-[148px] xl:mb-[180px]">
      <Image
        src="/images/contacts/hero/bgImage.webp"
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover object-left"
      />
      <Container className="pt-[128px] pb-[46px] text-white xl:pt-[103px] xl:pb-[95px]">
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-[272px] text-center text-40med uppercase xl:mb-[243px] xl:text-48med"
        >
          Контакти
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ y: 30, delay: 0.4 })}
          className="mx-auto max-w-[283px] text-center text-14reg md:max-w-[428px] xl:text-16reg"
        >
          Ми завжди раді вам допомогти! Зв’яжіться з нами будь-яким зручним для вас способом, щоб
          отримати консультацію, забронювати подорож або організувати захід вашої мрії.
        </AnimatedWrapper>
      </Container>
    </section>
  );
}
