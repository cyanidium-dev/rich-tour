// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { usePromotionItemsPerPage } from "./usePromotionItemsPerPage";

const originalWidth = window.innerWidth;
afterEach(() => {
  cleanup();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
});

it.each([
  [0, 3],
  [1023, 3],
  [1024, 4],
  [1920, 4],
])("uses the existing list size at width %i", (width, expected) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  const rendered: number[] = [];
  const { result } = renderHook(() => {
    const value = usePromotionItemsPerPage();
    rendered.push(value);
    return value;
  });
  expect(rendered[0]).toBe(6);
  expect(result.current).toBe(expected);
});
