// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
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
  function Probe() {
    const value = useToursItemsPerPage();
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
