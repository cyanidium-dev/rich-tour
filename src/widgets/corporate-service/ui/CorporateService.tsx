import Link from "next/link";
import Image from "next/image";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { MainButton } from "@/shared/ui/index";
import { Container } from "@/shared/ui/index";
import AnimatedArrow from "./AnimatedArrow";

export default function CorporateService() {
  return (
    <section className="mb-[148px] text-white xl:mb-[180px]">
      <Container>
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30 })}
          className="relative overflow-hidden rounded-[12px]"
        >
          <Image
            src="/images/home/corporate/corporateBg.webp"
            alt="background"
            width={2240}
            height={966}
            className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
          />
          <AnimatedArrow />
          <div className="relative z-10 px-7 py-10 xl:pt-14 xl:pb-7">
            <AnimatedWrapper
              as="h2"
              animation={fadeInAnimation({ x: 30, delay: 0.4 })}
              className="mb-1 text-center text-16reg xl:text-24reg"
            >
              Корпоративне обслуговування
            </AnimatedWrapper>
            <AnimatedWrapper
              as="p"
              animation={fadeInAnimation({ x: -30, delay: 0.4 })}
              className="mx-auto mb-8 max-w-[514px] text-center text-32med xl:mb-7 xl:max-w-[867px] xl:text-48med"
            >
              Ваша поїздка — наша турбота!
            </AnimatedWrapper>
            <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.8 })}>
              <Link href="/corporate">
                <MainButton
                  variant="white"
                  className="mx-auto mb-[118px] h-12 w-[203px] text-14med xl:mb-[171px]"
                >
                  Переглянути
                </MainButton>
              </Link>
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30, delay: 1.2 })}
              as="p"
              className="mx-auto max-w-[545px] text-center text-14reg xl:text-16reg"
            >
              Rich Tour пропонує професійні рішення для корпоративних клієнтів. Ми знаємо, як
              важливо забезпечити комфорт, ефективність та бездоганну організацію для вашого
              бізнесу.
            </AnimatedWrapper>
          </div>
        </AnimatedWrapper>
      </Container>
    </section>
  );
}
