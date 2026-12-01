// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { useReviewsItemsPerPage } from "./useReviewsItemsPerPage";

const originalWidth = window.innerWidth;
afterEach(() => {
  cleanup();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
});

it.each([
  [0, 4],
  [1023, 4],
  [1024, 5],
  [1920, 5],
])("uses the existing list size at width %i", (width, expected) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  const rendered: number[] = [];
  const { result } = renderHook(() => {
    const value = useReviewsItemsPerPage();
    rendered.push(value);
    return value;
  });
  expect(rendered[0]).toBe(6);
  expect(result.current).toBe(expected);
});
