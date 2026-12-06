import { notFound } from "next/navigation";
import { afterEach, expect, it, vi } from "vitest";

import { OPTIONAL_READ_DEADLINE_MS, readOptional } from "./readOptional";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("waits three seconds at most", () => {
  expect(OPTIONAL_READ_DEADLINE_MS).toBe(3000);
});

it("returns the data and logs nothing", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(await readOptional("Team", () => Promise.resolve(["one"]), [])).toEqual(["one"]);
  expect(log).not.toHaveBeenCalled();
});

it("keeps data that is legitimately empty", async () => {
  expect(await readOptional("FAQ", () => Promise.resolve(null), "fallback")).toBeNull();
});

it("logs a failed read and returns the fallback", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const fallback: string[] = [];
  expect(
    await readOptional("Team", () => Promise.reject(new Error("Sanity is down")), fallback),
  ).toBe(fallback);
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "Team could not be loaded:",
    expect.stringContaining("Sanity is down"),
  );
});

it("returns the fallback when the read is slower than the deadline", async () => {
  vi.useFakeTimers();
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  let settled = false;
  const result = readOptional("Countries", () => new Promise<string[]>(() => undefined), []).then(
    (value) => {
      settled = true;
      return value;
    },
  );
  await vi.advanceTimersByTimeAsync(OPTIONAL_READ_DEADLINE_MS - 1);
  expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(await result).toEqual([]);
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "Countries took longer than 3000 ms; the page is shown without it.",
  );
  expect(vi.getTimerCount()).toBe(0);
});

it("does not log a late rejection after the deadline", async () => {
  vi.useFakeTimers();
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const result = readOptional(
    "Reviews",
    () =>
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("late")), OPTIONAL_READ_DEADLINE_MS + 10),
      ),
    null,
  );
  await vi.advanceTimersByTimeAsync(OPTIONAL_READ_DEADLINE_MS + 20);
  expect(await result).toBeNull();
  expect(log).toHaveBeenCalledOnce();
});

it("passes on the errors Next.js uses to control rendering", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  let control: unknown;
  try {
    notFound();
  } catch (error) {
    control = error;
  }
  await expect(readOptional("Team", () => Promise.reject(control), [])).rejects.toBe(control);
  expect(log).not.toHaveBeenCalled();
});
