// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { useToursItemsPerPage } from "./useToursItemsPerPage";

const originalWidth = window.innerWidth;
afterEach(() => {
  cleanup();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
});

it.each([
  [0, 3],
  [639, 3],
  [640, 4],
  [767, 4],
  [768, 6],
  [1023, 6],
  [1024, 8],
  [1920, 8],
])("uses the existing list size at width %i", (width, expected) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  const rendered: number[] = [];
  const { result } = renderHook(() => {
    const value = useToursItemsPerPage();
    rendered.push(value);
    return value;
  });
  expect(rendered[0]).toBe(6);
  expect(result.current).toBe(expected);
});
