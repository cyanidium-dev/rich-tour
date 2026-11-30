// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import type React from "react";
import { afterEach, expect, it, vi } from "vitest";

import CallBackForm from "../shared/forms/CallBackForm";
import ReviewForm from "./ReviewForm";

vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("../../shared/ui/notification-popup/NotificationPopUp", () => ({
  default: ({ isPopUpShown, description }: { isPopUpShown: boolean; description: string }) =>
    isPopUpShown ? <p role="alert">{description}</p> : null,
}));
vi.mock("../../shared/ui/backdrop/Backdrop", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("shows the review rate-limit message for a 429 response without JSON and submits the honeypot field", async () => {
  const fetch = vi.fn(async () => new Response("", { status: 429 }));
  vi.stubGlobal("fetch", fetch);
  const { container, getByRole } = render(<ReviewForm />);
  const trap = container.querySelector('[name="website"]') as HTMLInputElement;
  expect(trap.tabIndex).toBe(-1);
  expect(trap.autocomplete).toBe("off");
  expect(trap.getAttribute("aria-hidden")).toBe("true");
  expect(trap.className).toContain("-left-");
  for (const [name, value] of Object.entries({ name: "Тест", message: "Вигаданий відгук" }))
    fireEvent.change(container.querySelector(`[name="${name}"]`)!, { target: { value } });
  fireEvent.input(container.querySelector('[name="phone"]')!, {
    target: { value: "+38 (067) 123-45-67" },
  });
  fireEvent.submit(container.querySelector("form")!);
  await waitFor(() =>
    expect(getByRole("alert").textContent).toBe(
      "Забагато відгуків. Спробуйте ще раз через 10 хвилин.",
    ),
  );
  expect(
    JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string),
  ).toHaveProperty("website", "");
});
it("does not add the review honeypot to the footer callback form", () => {
  const { container } = render(
    <CallBackForm setIsError={vi.fn()} setIsNotificationShown={vi.fn()} />,
  );
  expect(container.querySelector('[name="website"]')).toBeNull();
});
