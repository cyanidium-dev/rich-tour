"use client";

import { useEffect, useRef, useState } from "react";

import type { TourShortInfo } from "@/entities/tour";
import { TourCard } from "@/entities/tour";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import { useToursBatchSize } from "@/hooks/useToursBatchSize";

export default function ToursList({ tours }: { tours: TourShortInfo[] }) {
  const itemsPerBatch = useToursBatchSize();
  const [loadedBatches, setLoadedBatches] = useState(1);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const visibleCount = loadedBatches * itemsPerBatch;

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || visibleCount >= tours.length) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setLoadedBatches((count) => count + 1);
        }
      },
      { rootMargin: "300px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [visibleCount, tours.length]);

  if (!tours.length) {
    return (
      <p className="pt-[80px] pb-[40px] text-center text-[22px] font-semibold text-black/70">
        В даній категорії немає турів
      </p>
    );
  }

  return (
    <div className="mt-[50px] flex flex-col items-center justify-center xl:mt-10">
      <ul className="flex w-full max-w-[325px] flex-col gap-5 sm:max-w-[440px] sm:flex-row sm:flex-wrap md:max-w-[718px] lg:max-w-[974px] xl:max-w-[1120px]">
        {tours.slice(0, visibleCount).map((tour) => (
          <AnimatedWrapper
            as="li"
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            key={tour._id}
            className="max-w-[325px] sm:max-w-[210px] md:max-w-[226px] lg:max-w-[228px] xl:max-w-[265px]"
          >
            <TourCard tour={tour} />
          </AnimatedWrapper>
        ))}
      </ul>
      {visibleCount < tours.length && (
        <div ref={loadMoreRef} aria-hidden="true" className="h-px w-full" />
      )}
    </div>
  );
}
