// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { TourHotel } from "@/entities/tour";

import Hotels from "./Hotels";
import HotelsList from "./HotelsList";

const scrollIntoView = vi.fn();

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
}));
vi.mock("./HotelsTitle", () => ({ default: () => <h2>Інформація про готелі</h2> }));
vi.mock("./HotelModalContent", () => ({
  default: ({
    title,
    shortDescriptionVideos,
    focusVideos,
  }: {
    title: string;
    shortDescriptionVideos?: unknown[];
    focusVideos?: boolean;
  }) => (
    <div
      data-testid="hotel-details"
      data-video-count={shortDescriptionVideos?.length}
      data-focus-videos={focusVideos}
    >
      <p>Подробиці: {title}</p>
    </div>
  ),
}));

function makeHotels(count: number): TourHotel[] {
  return Array.from({ length: count }, (_, index) => ({
    title: `Hotel ${index + 1}`,
    stars: 3,
    shortDescription: [{ _type: "block", children: [{ text: `Опис ${index + 1}` }] }],
    fullDescription: [],
    gallery: [`/hotel-${index + 1}.jpg`],
  }));
}

beforeEach(() => {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 1280 });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: scrollIntoView,
  });
  scrollIntoView.mockClear();
});
afterEach(cleanup);

it("shows two hotels under one heading and opens the selected hotel's details", () => {
  render(<HotelsList hotels={makeHotels(2)} />);

  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect(screen.getAllByRole("heading", { name: "Інформація про готелі" })).toHaveLength(1);
  expect(screen.queryByRole("navigation", { name: "Сторінки готелів" })).toBeNull();

  const detailsButton = screen.getAllByRole("button", { name: "Детальніше" })[1];
  detailsButton!.focus();
  fireEvent.click(detailsButton!);
  expect(screen.getByRole("dialog", { name: /Hotel 2/ })).toBeTruthy();
  expect(screen.getByText("Подробиці: Hotel 2")).toBeTruthy();

  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(detailsButton);
});

it("paginates five hotels and recalculates the current page after a resize", () => {
  render(<HotelsList hotels={makeHotels(5)} />);

  expect(screen.getAllByRole("article")).toHaveLength(4);
  fireEvent.click(screen.getByRole("button", { name: "Наступна сторінка готелів" }));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("heading", { name: "Hotel 5 3★" })).toBeTruthy();

  act(() => {
    window.innerWidth = 390;
    fireEvent.resize(window);
  });
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("heading", { name: "Hotel 2 3★" })).toBeTruthy();
  expect(screen.getAllByRole("button", { name: /^Сторінка готелів \d/ })).toHaveLength(5);
});

it("supports swiping on phones", () => {
  window.innerWidth = 390;
  const hotels = makeHotels(2);
  render(<HotelsList hotels={hotels} />);

  expect(screen.getAllByRole("article")).toHaveLength(1);
  const grid = screen.getByRole("article").parentElement;
  if (!grid) throw new Error("Hotel grid is missing");
  fireEvent.touchStart(grid, { touches: [{ clientX: 250, clientY: 100 }] });
  fireEvent.touchEnd(grid, { changedTouches: [{ clientX: 90, clientY: 105 }] });
  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
  expect(scrollIntoView.mock.contexts[0]).toBe(grid);
  expect(screen.getByRole("heading", { name: "Hotel 2 3★" })).toBeTruthy();
});

it("shows no hotel price in the single hotel and the hotel cards", () => {
  // Hotel prices left in old data must not reach the page.
  const hotels = makeHotels(2).map((hotel) => ({ ...hotel, price: 600 }));

  const single = render(<Hotels {...hotels[0]!} />);
  expect(single.container.textContent).not.toMatch(/від|600|€/);
  single.unmount();

  const list = render(<HotelsList hotels={hotels} />);
  expect(list.container.textContent).not.toMatch(/від|600|€/);
});

it("scrolls to the new hotel when a page is selected on a phone", () => {
  window.innerWidth = 390;
  render(<HotelsList hotels={makeHotels(2)} />);

  const grid = screen.getByRole("article").parentElement;
  const nextPageButton = screen.getAllByRole("button", { name: /2$/ })[0];
  fireEvent.click(nextPageButton!);

  expect(screen.getByRole("article").textContent).toContain("Hotel 2");
  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
  expect(scrollIntoView.mock.contexts[0]).toBe(grid);
});

it("omits missing stars in the single hotel and hotel card headings", () => {
  const hotel = { ...makeHotels(1)[0]!, stars: undefined };

  const single = render(<Hotels {...hotel} />);
  expect(screen.getByRole("heading", { name: "Hotel 1" })).toBeTruthy();
  single.unmount();

  render(<HotelsList hotels={[hotel, makeHotels(2)[1]!]} />);
  expect(screen.getByRole("heading", { name: "Hotel 1" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Hotel 2 3★" })).toBeTruthy();
});

it("keeps cards compact and opens short-description videos in the selected hotel's modal", () => {
  const hotels = makeHotels(2);
  hotels[1]!.shortDescription.push({
    _type: "hotelYoutube",
    _key: "video",
    videoId: "dQw4w9WgXcQ",
  });
  render(<HotelsList hotels={hotels} />);
  expect(screen.queryByRole("button", { name: "Відео: Hotel 1" })).toBeNull();
  expect(screen.queryByTestId("hotel-details")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Відео: Hotel 2" }));
  expect(screen.getByRole("dialog", { name: /Hotel 2/ })).toBeTruthy();
  expect(screen.getByTestId("hotel-details").getAttribute("data-video-count")).toBe("1");
  expect(screen.getByTestId("hotel-details").getAttribute("data-focus-videos")).toBe("true");
  fireEvent.keyDown(document, { key: "Escape" });
  fireEvent.click(screen.getAllByRole("button", { name: "Детальніше" })[1]!);
  expect(screen.getByTestId("hotel-details").getAttribute("data-focus-videos")).toBe("false");
});
