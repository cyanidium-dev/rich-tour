import type { MainTourCategoriesQueryResult } from "@/shared/api";

export type HomeTourCategory = Pick<MainTourCategoriesQueryResult[number], "title" | "image">;
