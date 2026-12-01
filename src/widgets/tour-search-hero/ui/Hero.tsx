import Image from "next/image";

import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";
import { Container } from "@/shared/ui/index";
import { SearchForm } from "@/features/tour-search";
import type { SearchOption } from "@/features/tour-search";

import imageAsset23 from "../assets/home/hero/bgImage.webp";
import AnimatedArrow from "./AnimatedArrow";

export default function Hero({ countries }: { countries: SearchOption[] }) {
  return (
    <section className="relative mb-[148px] overflow-hidden xl:mb-[180px]">
      <Image
        src={imageAsset23}
        alt="background"
        fill
        priority
        sizes="100vw"
        className="absolute top-0 left-0 -z-20 object-cover"
      />
      <Container className="relative pt-[35px] pb-[70px] xl:pt-[44px] xl:pb-[34px]">
        <AnimatedArrow />
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ x: -30 })}
          className="mx-auto mb-[110px] max-w-[283px] text-center text-14reg text-white md:max-w-[548px] xl:mb-[89px] xl:text-16reg"
        >
          Ми підберемо для вас ідеальний тур: пляжний релакс, захоплюючі екскурсії, або яскраві
          пригоди. Плануйте подорож легко та комфортно разом із професіоналами.
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ x: 30 })}
          className="mx-auto mb-[70px] max-w-[259px] text-center text-32med text-white uppercase md:max-w-[692px] xl:mb-[88px] xl:text-48med"
        >
          Відпочинок вашої мрії ближче, ніж здається
        </AnimatedWrapper>

        <SearchForm countries={countries} />
      </Container>
    </section>
  );
}
