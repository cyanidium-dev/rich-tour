// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import { useResponsiveValue } from "./useResponsiveValue";

const rules = [
  { minWidth: 1024, value: 8 },
  { minWidth: 768, value: 6 },
  { minWidth: 640, value: 4 },
  { minWidth: 0, value: 3 },
] as const;
const originalWidth = window.innerWidth;
const setWidth = (width: number) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setWidth(originalWidth);
});

it("returns the initial value before the first effect", () => {
  setWidth(375);
  const rendered: number[] = [];
  const { result } = renderHook(() => {
    const value = useResponsiveValue(99, rules);
    rendered.push(value);
    return value;
  });
  expect(rendered[0]).toBe(99);
  expect(result.current).toBe(3);
});

it("renders the initial value on the server", () => {
  setWidth(375);
  function Probe() {
    return <span>{useResponsiveValue(99, rules)}</span>;
  }
  expect(renderToString(<Probe />)).toBe("<span>99</span>");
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
])("selects a value at width %i", (width, expected) => {
  setWidth(width);
  const { result } = renderHook(() => useResponsiveValue(99, rules));
  expect(result.current).toBe(expected);
});

it("recalculates after resizing in both directions", () => {
  setWidth(375);
  const { result } = renderHook(() => useResponsiveValue(99, rules));
  expect(result.current).toBe(3);
  for (const [width, expected] of [
    [640, 4],
    [768, 6],
    [1024, 8],
    [375, 3],
  ]) {
    act(() => {
      setWidth(width!);
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(expected);
  }
});

it("removes the same resize listener on unmount", () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  const { unmount } = renderHook(() => useResponsiveValue(99, rules));
  const resizeCalls = add.mock.calls.filter(([name]) => name === "resize");
  expect(resizeCalls).toHaveLength(1);
  unmount();
  expect(remove).toHaveBeenCalledWith("resize", resizeCalls[0]![1]);
});
