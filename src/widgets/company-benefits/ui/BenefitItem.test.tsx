// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import React from "react";
import type { EffectCallback, PropsWithChildren } from "react";
import { afterEach, expect, it, vi } from "vitest";

import BenefitItem from "./BenefitItem";

const state = vi.hoisted(() => ({
  inView: false,
  stop: vi.fn(),
  animate: vi.fn(),
  effects: [] as ReturnType<EffectCallback>[],
}));
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof React>();
  return {
    ...actual,
    useEffect: (effect: EffectCallback, dependencies: React.DependencyList) =>
      actual.useEffect(() => {
        const result = effect();
        state.effects.push(result);
        return result;
      }, dependencies),
  };
});
vi.mock("framer-motion", () => ({
  animate: (...args: unknown[]) => {
    state.animate(...args);
    return { stop: state.stop };
  },
  useInView: () => state.inView,
  useMotionValue: () => 0,
  useTransform: (value: number, transform: (value: number) => number) => transform(value),
  motion: {
    li: ({ children }: PropsWithChildren) => React.createElement("li", null, children),
    span: ({ children }: PropsWithChildren) => React.createElement("span", null, children),
  },
}));
vi.mock("@/shared/ui", () => ({ listItemVariants: {} }));
afterEach(() => {
  cleanup();
  state.inView = false;
  state.effects.length = 0;
  vi.clearAllMocks();
});

it("returns undefined to React while the counter is outside the viewport", () => {
  const view = render(<BenefitItem benefit={{ value: "15+", description: "Fixture" }} />);
  expect(state.effects).toEqual([undefined]);
  expect(state.animate).not.toHaveBeenCalled();
  view.unmount();
  expect(state.stop).not.toHaveBeenCalled();
});

it("returns the animation cleanup to React and stops it on unmount", () => {
  state.inView = true;
  const view = render(<BenefitItem benefit={{ value: "15+", description: "Fixture" }} />);
  expect(state.effects).toEqual([expect.any(Function)]);
  expect(state.animate).toHaveBeenCalledWith(0, 15, { duration: 5, ease: "easeOut" });
  expect(state.stop).not.toHaveBeenCalled();
  view.unmount();
  expect(state.stop).toHaveBeenCalledTimes(1);
});
