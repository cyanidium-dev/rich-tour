"use client";

import { useResponsiveValue } from "@/shared/lib";

const rules = [
  { minWidth: 1024, value: 5 },
  { minWidth: 0, value: 4 },
] as const;

export const useReviewsItemsPerPage = () => {
  return useResponsiveValue(6, rules);
};
