"use client";

import { useEffect, useState } from "react";

interface ResponsiveValueRule {
  minWidth: number;
  value: number;
}

// Rules are stable and ordered from the largest minimum width to the smallest.
export function useResponsiveValue(initialValue: number, rules: readonly ResponsiveValueRule[]) {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    const updateValue = () => {
      setValue(rules.find((rule) => window.innerWidth >= rule.minWidth)?.value ?? initialValue);
    };

    updateValue();
    window.addEventListener("resize", updateValue);
    return () => window.removeEventListener("resize", updateValue);
  }, [initialValue, rules]);

  return value;
}
