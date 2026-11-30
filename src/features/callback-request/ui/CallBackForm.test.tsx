// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import CallBackForm from "./CallBackForm";

afterEach(cleanup);

it("does not add the review honeypot to the footer callback form", () => {
  const { container } = render(
    <CallBackForm setIsError={vi.fn()} setIsNotificationShown={vi.fn()} />,
  );
  expect(container.querySelector('[name="website"]')).toBeNull();
});
