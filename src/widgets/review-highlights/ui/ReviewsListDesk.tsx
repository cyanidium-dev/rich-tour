import { Suspense } from "react";

import { ReviewCard, type Review } from "@/entities/review";
import AnimatedListItem from "@/components/shared/animation/AnimatedListItem";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { listVariants } from "@/components/shared/animation/animationVariants";
import Loader from "@/components/shared/loader/Loader";

export default async function ReviewsListDesk({ items }: { items: Review[] }) {
  if (!items || !items.length) {
    return null;
  }

  return (
    <Suspense fallback={<Loader />}>
      <AnimatedWrapper
        as="ul"
        animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
        className="mt-10 hidden gap-x-5 lg:flex"
      >
        {items.map((review, idx) => (
          <AnimatedListItem key={idx} className="max-w-[325px] xl:max-w-[360px]">
            <ReviewCard review={review} />
          </AnimatedListItem>
        ))}
      </AnimatedWrapper>
    </Suspense>
  );
}
