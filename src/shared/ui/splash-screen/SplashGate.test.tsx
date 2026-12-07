// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import SplashGate from "./SplashGate";

vi.mock("next/dynamic", () => ({ default: () => LottieSplashScreen }));

function LottieSplashScreen({ visible }: { visible: boolean }) {
  return visible ? <div data-testid="splash" /> : null;
}

const page = (
  <SplashGate>
    <span>Page content</span>
  </SplashGate>
);

function reduceMotion(matches: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches }));
}

function contentDisplay() {
  return screen.getByText("Page content").parentElement?.style.display;
}

beforeEach(() => {
  vi.useFakeTimers();
  reduceMotion(false);
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("renders hidden page content and no splash on the server", () => {
  const markup = renderToString(page);
  expect(markup).toContain('style="display:none"');
  expect(markup).not.toContain('data-testid="splash"');
});

it("shows content immediately for reduced motion without marking the splash played", () => {
  reduceMotion(true);
  render(page);
  expect(contentDisplay()).toBe("block");
  expect(screen.queryByTestId("splash")).toBeNull();
  void act(() => vi.advanceTimersByTime(2200));
  expect(sessionStorage.getItem("splashPlayed")).toBeNull();
});

it("skips a splash that was already played", () => {
  sessionStorage.setItem("splashPlayed", "true");
  render(page);
  expect(contentDisplay()).toBe("block");
  expect(screen.queryByTestId("splash")).toBeNull();
});

it("plays once and reveals content after 2200 ms", () => {
  render(page);
  expect(contentDisplay()).toBe("none");
  expect(screen.getByTestId("splash")).toBeTruthy();
  void act(() => vi.advanceTimersByTime(2199));
  expect(screen.getByTestId("splash")).toBeTruthy();
  void act(() => vi.advanceTimersByTime(1));
  expect(contentDisplay()).toBe("block");
  expect(screen.queryByTestId("splash")).toBeNull();
  expect(sessionStorage.getItem("splashPlayed")).toBe("true");
});

it("cancels the timer on unmount", () => {
  const { unmount } = render(page);
  unmount();
  void act(() => vi.advanceTimersByTime(2200));
  expect(sessionStorage.getItem("splashPlayed")).toBeNull();
});
