"use client";

import { useResponsiveValue } from "@/shared/lib";

const rules = [
  { minWidth: 1280, value: 10 },
  { minWidth: 768, value: 8 },
  { minWidth: 0, value: 5 },
] as const;

export default function useOrdersPerPage() {
  return useResponsiveValue(10, rules);
}
