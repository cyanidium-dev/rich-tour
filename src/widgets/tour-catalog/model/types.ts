import type { AllActiveTourCategoriesQueryResult } from "@/shared/api";

export type TourCategory = Pick<AllActiveTourCategoriesQueryResult[number], "_id" | "title">;
