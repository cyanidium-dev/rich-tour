import { connection } from "next/server";

import { Container } from "@/shared/ui";
import { getReviews } from "@/entities/review/server";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import AnimatedArrow from "./AnimatedArrow";
import ReviewForm from "./ReviewForm";
import ReviewsList from "./ReviewsList";

export default async function Reviews() {
  await connection();
  const reviews = await getReviews();

  return (
    <section className="mb-[148px] pt-9 md:pt-16 xl:mb-[180px]">
      <Container className="relative">
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-[78px] text-center text-36med xl:mb-[53px] xl:text-48med"
        >
          Відгуки
        </AnimatedWrapper>
        <AnimatedArrow />
        <div className="flex flex-col gap-y-16 md:flex-row-reverse md:justify-between md:gap-x-8 xl:gap-x-[115px]">
          <ReviewForm />
          <ReviewsList items={reviews} />
        </div>
      </Container>
    </section>
  );
}
