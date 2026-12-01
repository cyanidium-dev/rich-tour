"use client";

import { useResponsiveValue } from "@/shared/lib";

const rules = [
  { minWidth: 1024, value: 8 },
  { minWidth: 768, value: 6 },
  { minWidth: 640, value: 4 },
  { minWidth: 0, value: 3 },
] as const;

export const useToursItemsPerPage = () => {
  return useResponsiveValue(6, rules);
};
