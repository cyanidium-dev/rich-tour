// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import useOrdersPerPage from "./useOrdersPerPage";

const originalWidth = window.innerWidth;
afterEach(() => {
  cleanup();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
});

it.each([
  [0, 5],
  [767, 5],
  [768, 8],
  [1279, 8],
  [1280, 10],
  [1920, 10],
])("uses the existing list size at width %i", (width, expected) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  const rendered: number[] = [];
  const { result } = renderHook(() => {
    const value = useOrdersPerPage();
    rendered.push(value);
    return value;
  });
  expect(rendered[0]).toBe(10);
  expect(result.current).toBe(expected);
});
