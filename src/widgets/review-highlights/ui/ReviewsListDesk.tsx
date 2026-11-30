import { Suspense } from "react";

import { AnimatedListItem, AnimatedWrapper, listVariants, Loader } from "@/shared/ui";
import { ReviewCard, type Review } from "@/entities/review";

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
