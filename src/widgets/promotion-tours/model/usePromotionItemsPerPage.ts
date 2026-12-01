"use client";

import { useResponsiveValue } from "@/shared/lib";

const rules = [
  { minWidth: 1024, value: 4 },
  { minWidth: 0, value: 3 },
] as const;

export const usePromotionItemsPerPage = () => {
  return useResponsiveValue(6, rules);
};
