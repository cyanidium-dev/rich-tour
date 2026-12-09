"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { TourShortInfo } from "@/entities/tour";

import type { TourCategory } from "../model/types";
import TabMenu from "./TabMenu";
import ToursList from "./ToursList";

export default function Tours({
  categories,
  tours,
}: {
  categories: TourCategory[];
  tours: TourShortInfo[];
}) {
  const searchParams = useSearchParams();
  const categoriesWithTours = useMemo(
    () =>
      categories.filter((item) =>
        tours.some((tour) => tour.categories?.some((category) => category._ref === item._id)),
      ),
    [categories, tours],
  );
  const requestedCategory = searchParams.get("category") ?? "all";
  const initialCategoryId =
    categoriesWithTours.find((item) => item.title === requestedCategory)?._id ?? "all";
  const [activeCategoryId, setActiveCategoryId] = useState(initialCategoryId);

  const filteredTours = useMemo(
    () =>
      activeCategoryId === "all"
        ? tours
        : tours.filter((tour) =>
            tour.categories?.some((category) => category._ref === activeCategoryId),
          ),
    [activeCategoryId, tours],
  );

  return (
    <section className="section-spacing pt-[33px]">
      <Container>
        <AnimatedWrapper
          as="h1"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-10 text-center text-36med xl:text-48med"
        >
          Тури
        </AnimatedWrapper>
        <TabMenu
          categories={categoriesWithTours}
          activeCategoryId={activeCategoryId}
          onChange={setActiveCategoryId}
        />
        <ToursList key={activeCategoryId} tours={filteredTours} />
      </Container>
    </section>
  );
}
