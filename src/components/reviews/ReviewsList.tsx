"use client";

import { Suspense } from "react";

import { ReviewCard, type Review } from "@/entities/review";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
// import { reviewsList } from "../shared/reviews/mockedData";
import { listVariants } from "@/components/shared/animation/animationVariants";
import Loader from "@/components/shared/loader/Loader";
import { useReviewsItemsPerPage } from "@/hooks/useReviewsItemsPerPage";

import AnimatedListItem from "../shared/animation/AnimatedListItem";
import Pagination from "../shared/pagination/Pagination";

const SECTION_ID = "review-page-reviews";

export default function ReviewsList({ items }: { items: Review[] }) {
  if (!items || !items.length) {
    return null;
  }

  return (
    <Suspense fallback={<Loader />}>
      <div id={SECTION_ID} className="md:max-w-[66.07%]">
        <Pagination
          items={items}
          scrollTargetId={SECTION_ID}
          useItemsPerPage={useReviewsItemsPerPage}
          renderItems={(currentItems) => (
            <AnimatedWrapper
              key={currentItems.map((review) => review.id).join(":")}
              as="ul"
              animation={listVariants({
                staggerChildren: 0.5,
                delayChildren: 0.4,
              })}
              className="flex flex-col gap-y-5"
            >
              {currentItems.map((review) => (
                <AnimatedListItem key={review.id}>
                  <ReviewCard review={review} />
                </AnimatedListItem>
              ))}
            </AnimatedWrapper>
          )}
        />
      </div>
    </Suspense>
  );
}
