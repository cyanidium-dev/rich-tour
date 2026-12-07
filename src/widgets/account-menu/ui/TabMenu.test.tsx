// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { afterEach, expect, it, vi } from "vitest";

import { loadPage } from "@/shared/lib";
import { getRememberedCredentials, saveRememberedCredentials } from "@/features/auth";

import TabMenu from "./TabMenu";
import type TabMenuItem from "./TabMenuItem";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => "/agent",
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/shared/lib/fullPageNavigation", () => ({ loadPage: vi.fn() }));
vi.mock("./TabMenuItem", async (importOriginal) => {
  const { default: Item } = await importOriginal<{ default: typeof TabMenuItem }>();
  return {
    default: (props: React.ComponentProps<typeof Item>) => (
      <Item
        {...props}
        handleTabClick={() => {
          // The real button doesn't consume the click promise. Observe the reload after rejection.
          void Promise.resolve(props.handleTabClick()).catch(() => undefined);
        }}
      />
    ),
  };
});
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: { children: React.ReactNode }) => <ul>{children}</ul>,
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([
  ["agent", false],
  ["agent", true],
  ["agency", false],
  ["agency", true],
] as const)("fully reloads after logout for %s (fetch rejects: %s)", async (variant, rejects) => {
  const response = Promise.withResolvers<Response>();
  const fetchMock = vi.fn(() => response.promise);
  vi.stubGlobal("fetch", fetchMock);
  render(<TabMenu activeTab="orders" variant={variant} />);

  fireEvent.click(screen.getByRole("button", { name: "Вийти з профілю" }));
  expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
  expect(loadPage).not.toHaveBeenCalled();

  if (rejects) response.reject(new Error("network fixture"));
  else response.resolve(new Response());

  await waitFor(() => expect(loadPage).toHaveBeenCalledExactlyOnceWith("/"));
  expect(push).not.toHaveBeenCalled();
});

it("removes the remembered email when either account signs out", () => {
  const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
  vi.stubGlobal("fetch", fetchMock);
  for (const variant of ["agent", "agency"] as const) {
    saveRememberedCredentials({ email: "agent@example.com" });
    expect(getRememberedCredentials()).toEqual({ email: "agent@example.com" });
    const { container, unmount } = render(<TabMenu activeTab="orders" variant={variant} />);
    const buttons = container.querySelectorAll("button");
    fireEvent.click(buttons[buttons.length - 1]!);
    expect(getRememberedCredentials()).toBeNull();
    expect(window.localStorage.length).toBe(0);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    unmount();
  }
});
