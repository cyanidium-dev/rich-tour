// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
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
  function Probe() {
    const value = useReviewsItemsPerPage();
    rendered.push(value);
    return <span>{value}</span>;
  }

  const container = document.createElement("div");
  container.innerHTML = renderToString(<Probe />);
  rendered.length = 0;
  const hydrated = render(<Probe />, { hydrate: true, container });
  expect(rendered[0]).toBe(6);
  expect(container.textContent).toBe(String(expected));
  hydrated.unmount();

  rendered.length = 0;
  render(<Probe />);
  expect(rendered[0]).toBe(expected);
});
