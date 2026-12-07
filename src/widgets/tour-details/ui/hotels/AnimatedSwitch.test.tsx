// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { AnimatedWrapper } from "@/shared/ui";

import AnimatedSwitch from "./AnimatedSwitch";

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}

it.each([
  ["AnimatedWrapper", AnimatedWrapper],
  ["AnimatedSwitch", AnimatedSwitch],
] as const)("%s renders the requested ul element", (_name, Component) => {
  render(
    <Component as="ul">
      <li>Hotel</li>
    </Component>,
  );
  expect(screen.getByRole("list").tagName).toBe("UL");
});

it.each([
  ["AnimatedWrapper", AnimatedWrapper],
  ["AnimatedSwitch", AnimatedSwitch],
] as const)("%s keeps child state when wrapper props change", (_name, Component) => {
  const { rerender } = render(
    <Component className="before">
      <Counter />
    </Component>,
  );
  fireEvent.click(screen.getByRole("button", { name: "0" }));
  rerender(
    <Component className="after">
      <Counter />
    </Component>,
  );
  expect(screen.getByRole("button").textContent).toBe("1");
});

void (() => {
  // @ts-expect-error Only the supported Motion tags are accepted.
  return <AnimatedWrapper as="section" />;
});

void (() => {
  // @ts-expect-error Only the supported Motion tags are accepted.
  return <AnimatedSwitch as="section" />;
});
