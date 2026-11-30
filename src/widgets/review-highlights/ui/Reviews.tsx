import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";

import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import { MainButton } from "@/shared/ui";
import { Container } from "@/shared/ui";
import ReviewsSwiperMob from "@/widgets/review-highlights/ui/ReviewsSwiperMob";
import ReviewsListDesk from "@/widgets/review-highlights/ui/ReviewsListDesk";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";

import { getReviews } from "@/entities/review/server";

export default async function Reviews() {
  await connection();
  const reviews = await getReviews(true);

  return (
    <section className="mb-[68px] md:mb-[180px]">
      <Container className="gap-x-5 md:flex">
        <div className="md:w-[65.4%]">
          <div className="mb-8 items-center gap-x-[42px] md:flex md:gap-x-7 lg:gap-x-[42px]">
            <AnimatedWrapper
              animation={fadeInAnimation({ x: -30 })}
              className="flex items-center gap-x-[42px] md:gap-x-7 lg:gap-x-[42px]"
            >
              <h2 className="mb-5 text-40med md:text-32med xl:mb-8 xl:text-48med">Відгуки</h2>
              <Image
                src="/images/home/reviews/arrow.svg"
                alt="arrow"
                width="81"
                height="15"
                className="mb-4 h-auto w-[81px] md:w-[50px] lg:w-[81px] xl:mb-6"
              />
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ x: 30 })}
              as="p"
              className="text-16med md:mb-4 md:max-w-[185px] xl:mb-6 xl:max-w-[265px] xl:text-20med"
            >
              Що кажуть наші клієнти про SMART тури?
            </AnimatedWrapper>
          </div>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            as="p"
            className="mb-[52px] xl:mb-8 xl:max-w-[550px]"
          >
            Ми пишаємося тим, що наші клієнти залишаються задоволеними своїми подорожами. Читайте
            відгуки реальних людей, які вже скористалися нашими послугами, і переконайтеся, що ваш
            відпочинок у надійних руках!
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            className="w-full max-w-[325px] md:max-w-[265px]"
          >
            <Link href="/reviews">
              <MainButton className="h-12 w-full text-14med">Переглянути всі відгуки</MainButton>
            </Link>
          </AnimatedWrapper>
        </div>
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30, delay: 0.4 })}
          className="relative mt-9 hidden aspect-[325/217] overflow-hidden rounded-[12px] md:mt-0 md:block md:w-[40.6%]"
        >
          <Image
            src="/images/home/reviews/balloons.webp"
            alt="balloons"
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
          />
        </AnimatedWrapper>
      </Container>
      <ReviewsSwiperMob items={reviews} />
      <Container>
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30, delay: 0.4 })}
          className="relative mt-9 aspect-[325/217] overflow-hidden rounded-[12px] md:hidden"
        >
          <Image
            src="/images/home/reviews/balloons.webp"
            alt="balloons"
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
          />
        </AnimatedWrapper>
        <ReviewsListDesk items={reviews} />
      </Container>
    </section>
  );
}
