// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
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
  function Probe() {
    const value = usePromotionItemsPerPage();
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
