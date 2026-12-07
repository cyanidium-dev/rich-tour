"use client";

import { useSyncExternalStore } from "react";

type ResponsiveValueRule = {
  minWidth: number;
  value: number;
};

function subscribeToResize(onResize: () => void) {
  window.addEventListener("resize", onResize);
  return () => window.removeEventListener("resize", onResize);
}

// Rules are ordered from the largest minimum width to the smallest.
export function useResponsiveValue(initialValue: number, rules: readonly ResponsiveValueRule[]) {
  return useSyncExternalStore(
    subscribeToResize,
    () => rules.find((rule) => window.innerWidth >= rule.minWidth)?.value ?? initialValue,
    () => initialValue,
  );
}
