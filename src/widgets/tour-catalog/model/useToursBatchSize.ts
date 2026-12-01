"use client";

import { useResponsiveValue } from "@/shared/lib";

const rules = [
  { minWidth: 1024, value: 12 },
  { minWidth: 0, value: 3 },
] as const;

export function useToursBatchSize() {
  return useResponsiveValue(3, rules);
}
