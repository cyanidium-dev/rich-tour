// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import CallBackForm from "./CallBackForm";

afterEach(cleanup);

it("adds the hidden honeypot only when the form asks for it", () => {
  const plain = render(<CallBackForm setIsError={vi.fn()} setIsNotificationShown={vi.fn()} />);
  expect(plain.container.querySelector('[name="website"]')).toBeNull();
  cleanup();
  const { container } = render(
    <CallBackForm honeypot setIsError={vi.fn()} setIsNotificationShown={vi.fn()} />,
  );
  const trap = container.querySelector('[name="website"]');
  expect(trap).toBeInstanceOf(HTMLInputElement);
  expect(trap?.getAttribute("tabindex")).toBe("-1");
  expect(trap?.getAttribute("aria-hidden")).toBe("true");
});
