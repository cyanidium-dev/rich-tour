// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import type React from "react";
import { afterEach, expect, it, vi } from "vitest";

import {
  getRememberedCredentials,
  saveRememberedCredentials,
} from "@/lib/auth/rememberedCredentials";

import TabMenu from "./TabMenu";

vi.mock("next/navigation", () => ({
  usePathname: () => "/agent",
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/components/shared/animation/AnimatedWrapper", () => ({
  default: ({ children }: { children: React.ReactNode }) => <ul>{children}</ul>,
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

it("removes the remembered email when either account signs out", () => {
  const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
  vi.stubGlobal("fetch", fetchMock);
  for (const variant of ["agent", "agency"] as const) {
    saveRememberedCredentials({ email: "agent@example.com" });
    expect(getRememberedCredentials()).toEqual({ email: "agent@example.com" });
    const { container, unmount } = render(<TabMenu activeTab="orders" variant={variant} />);
    const buttons = container.querySelectorAll("button");
    fireEvent.click(buttons[buttons.length - 1]);
    expect(getRememberedCredentials()).toBeNull();
    expect(window.localStorage.length).toBe(0);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    unmount();
  }
});
