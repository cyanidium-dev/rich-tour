// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { useToursBatchSize } from "./useToursBatchSize";

const originalWidth = window.innerWidth;
afterEach(() => {
  cleanup();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
});

it.each([
  [0, 3],
  [1023, 3],
  [1024, 12],
  [1920, 12],
])("uses the existing list size at width %i", (width, expected) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  const rendered: number[] = [];
  const { result } = renderHook(() => {
    const value = useToursBatchSize();
    rendered.push(value);
    return value;
  });
  expect(rendered[0]).toBe(3);
  expect(result.current).toBe(expected);
});
