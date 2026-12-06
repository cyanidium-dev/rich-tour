import { after } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import type { JournalEvent } from "../model/events";
import { recordJournalEvent } from "./record";
import { protectJournalSecrets, withServerErrorJournal } from "./serverErrorJournal";
import { writeJournalEvent } from "./writer";

vi.mock("server-only", () => ({}));
vi.mock(import("next/server"), async (original) => ({
  ...(await original()),
  after: vi.fn(),
}));
vi.mock("./writer", () => ({ writeJournalEvent: vi.fn() }));

const event: JournalEvent = {
  category: "login",
  code: "LOGIN_UNKNOWN_USER",
  details: { request: {} },
};

beforeEach(() => vi.resetAllMocks());

it("schedules a write in after and returns before writing", async () => {
  expect(recordJournalEvent(event)).toBeUndefined();
  expect(after).toHaveBeenCalledExactlyOnceWith(expect.any(Function));
  expect(writeJournalEvent).not.toHaveBeenCalled();
  const task = vi.mocked(after).mock.calls[0]?.[0];
  if (typeof task !== "function") throw new Error("after callback missing");
  await task();
  expect(writeJournalEvent).toHaveBeenCalledExactlyOnceWith(event, expect.any(Date));
});

it("remains best effort if after is called outside a request", () => {
  vi.mocked(after).mockImplementation(() => {
    throw new Error("no after context");
  });
  expect(() => recordJournalEvent(event)).not.toThrow();
  expect(writeJournalEvent).not.toHaveBeenCalled();
});

it.each([
  { category: "login", code: "LOGIN_SERVER_ERROR" },
  { category: "signup", code: "SIGNUP_SERVER_ERROR" },
  { category: "password", code: "PASSWORD_SERVER_ERROR" },
  { category: "booking", code: "BOOKING_SERVER_ERROR" },
] as const)(
  "records $code, removes protected values and throws a new error carrying only the code",
  async ({ category, code }) => {
    const error = new Error("Request failed with fixture-password-marker");
    const request = new Request("https://example.invalid", {
      headers: { "user-agent": "fixture browser" },
    });
    const wrapped = withServerErrorJournal(category, () => {
      protectJournalSecrets(request, ["fixture-password-marker"]);
      return Promise.reject(error);
    });
    const thrown: unknown = await wrapped(request).catch((failure: unknown) => failure);
    expect(thrown).toBeInstanceOf(Error);
    expect(thrown).not.toBe(error);
    expect(thrown).toHaveProperty("message", code);
    expect(thrown).not.toHaveProperty("cause");
    expect(String((thrown as Error).stack)).not.toContain("fixture-password-marker");
    expect(after).toHaveBeenCalledOnce();
    const task = vi.mocked(after).mock.calls[0]?.[0];
    if (typeof task !== "function") throw new Error("after callback missing");
    await task();
    expect(writeJournalEvent).toHaveBeenCalledExactlyOnceWith(
      {
        category,
        code,
        details: {
          error: { name: "Error", message: "Request failed with [приховано]" },
          request: { userAgent: "fixture browser" },
        },
      },
      expect.any(Date),
    );
  },
);

it("passes through a successful response without writing an event", async () => {
  const response = new Response("fixture", { status: 201 });
  const wrapped = withServerErrorJournal("login", () => Promise.resolve(response));
  await expect(wrapped(new Request("https://example.invalid"))).resolves.toBe(response);
  expect(after).not.toHaveBeenCalled();
});
