"use client";

import { Suspense } from "react";

import { AnimatedListItem, AnimatedWrapper, listVariants, Loader, Pagination } from "@/shared/ui";
import { ReviewCard, type Review } from "@/entities/review";

import { useReviewsItemsPerPage } from "../model/useReviewsItemsPerPage";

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
