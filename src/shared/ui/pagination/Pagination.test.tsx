// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import { useResponsiveValue } from "@/shared/lib";

import Pagination from "./Pagination";

vi.mock("next/navigation", () => {
  const router = { push: vi.fn(), replace: vi.fn() };
  const params = new URLSearchParams("page=5");
  return {
    useRouter: () => router,
    usePathname: () => "/reviews",
    useSearchParams: () => params,
  };
});

vi.mock("../animation/AnimatedWrapper", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  (useSearchParams() as unknown as URLSearchParams).set("page", "5");
});

it.each([
  ["reviews on desktop", (): number => 5, 1280, 23, 5, [21, 22, 23]],
  ["reviews on mobile", (): number => 4, 375, 23, 6, [21, 22, 23]],
  ["tours and search on mobile", (): number => 3, 375, 17, 6, [16, 17]],
  ["tours and search on tablet", (): number => 4, 700, 15, 4, [13, 14, 15]],
  ["home promotions on tablet", (): number => 3, 900, 10, 4, [10]],
  ["agent and agency orders on mobile", (): number => 5, 375, 22, 5, [21, 22]],
] as const)(
  "keeps the last %s page on refresh",
  async (_section, useItemsPerPage, width, itemCount, page, expected) => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
    (useSearchParams() as unknown as URLSearchParams).set("page", String(page));
    const items = Array.from({ length: itemCount }, (_, index) => index + 1);

    render(
      <Pagination
        items={items}
        scrollTargetId="missing"
        useItemsPerPage={useItemsPerPage}
        renderItems={(pageItems) => (
          <div>
            {pageItems.map((item) => (
              <span data-testid="item" key={item}>
                {item}
              </span>
            ))}
          </div>
        )}
      />,
    );

    await waitFor(() =>
      expect(screen.getAllByTestId("item").map((item) => Number(item.textContent))).toEqual(
        expected,
      ),
    );
    expect(useRouter().replace).not.toHaveBeenCalled();
  },
);

function MountOnlyList({ items }: { items: number[] }) {
  const [visibleCount] = useState(items.length);
  return (
    <div>
      {items.slice(0, visibleCount).map((item) => (
        <span data-testid="visible-item" key={item}>
          {item}
        </span>
      ))}
    </div>
  );
}

it("remounts page content when returning from a short last page", async () => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1280 });
  const items = Array.from({ length: 23 }, (_, index) => index + 1);

  render(
    <Pagination
      items={items}
      scrollTargetId="missing"
      useItemsPerPage={() => 5}
      renderItems={(pageItems) => <MountOnlyList items={pageItems} />}
    />,
  );

  await waitFor(() => expect(screen.getAllByTestId("visible-item")).toHaveLength(3));
  fireEvent.click(screen.getByRole("button", { name: "4" }));
  expect(screen.getAllByTestId("visible-item").map((item) => item.textContent)).toEqual([
    "16",
    "17",
    "18",
    "19",
    "20",
  ]);
});

function useFivePerPage() {
  return 5;
}

function useMeasuredPageSize() {
  return useResponsiveValue(10, [{ minWidth: 0, value: 5 }]);
}

function page(useItemsPerPage = useFivePerPage) {
  return (
    <Pagination
      items={Array.from({ length: 25 }, (_, index) => index + 1)}
      scrollTargetId="missing"
      useItemsPerPage={useItemsPerPage}
      renderItems={(items) => <span data-testid="page-items">{items.join(",")}</span>}
    />
  );
}

it("renders the new page when the URL changes", () => {
  const { rerender } = render(page());
  expect(screen.getByTestId("page-items").textContent).toBe("21,22,23,24,25");
  (useSearchParams() as unknown as URLSearchParams).set("page", "2");
  rerender(page());
  expect(screen.getByTestId("page-items").textContent).toBe("6,7,8,9,10");
});

it("renders the last page and corrects an out-of-range URL", () => {
  (useSearchParams() as unknown as URLSearchParams).set("page", "9");
  render(page());
  expect(screen.getByTestId("page-items").textContent).toBe("21,22,23,24,25");
  expect(useRouter().replace).toHaveBeenCalledWith("/reviews?page=5", { scroll: false });
});

it("does not correct a valid URL using the server page size during hydration", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToString(page(useMeasuredPageSize));
  expect(container.querySelector('[data-testid="page-items"]')?.textContent).toBe("21,22,23,24,25");
  const { getByTestId } = render(page(useMeasuredPageSize), { hydrate: true, container });
  expect(getByTestId("page-items").textContent).toBe("21,22,23,24,25");
  expect(useRouter().replace).not.toHaveBeenCalled();
});
