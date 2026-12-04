// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import axios, { AxiosError, type AxiosResponse } from "axios";
import { afterEach, expect, it, vi } from "vitest";

import type { BookingDepartureOption } from "@/entities/tour";

import { emptyTraveler, type BookingValues } from "../model/schemas";
import { useBookingSubmission } from "./useBookingSubmission";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const values = {
  date: "departure-1",
  travelersQty: 1,
  email: "fixture@example.invalid",
  phone: "+380000000000",
  travelers: [emptyTraveler()],
} as BookingValues;
const departure = {
  key: "departure-1",
  label: "01.01.2030",
  crmNumber: "7",
} as BookingDepartureOption;

async function submitWithError(status: number, data: unknown) {
  const post = vi.spyOn(axios, "post").mockRejectedValue(
    new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
      status,
      data,
    } as AxiosResponse),
  );
  const setErrorText = vi.fn();
  const { result } = renderHook(() =>
    useBookingSubmission({
      reset: vi.fn(),
      setIsError: vi.fn(),
      setIsNotificationShown: vi.fn(),
      setIsPopUpShown: vi.fn(),
      setErrorText,
      resolveDeparture: () => departure,
    }),
  );
  await act(() => result.current.submitForm(values));
  const sent = post.mock.calls[0]?.[1] as { requestId: string };
  return { message: setErrorText.mock.lastCall?.[0] as string, requestId: sent.requestId };
}

it("lists the route's validation fields with its request id", async () => {
  const { message } = await submitWithError(400, {
    error: "VALIDATION_FAILED",
    requestId: "server-request",
    fields: ["First", "Second"],
  });
  expect(message).toBe(
    "VALIDATION_FAILED\n\nHTTP сайту: 400\n\nID бронювання: server-request\n\nFirst\nSecond",
  );
});

it("lists validation fields without a server request id under the local id", async () => {
  const { message, requestId } = await submitWithError(400, { fields: ["Only"] });
  expect(message).toBe(`VALIDATION_FAILED

HTTP сайту: 400

ID бронювання: ${requestId}

Only`);
});

it.each([null, [], "text", { fields: "not a list" }, { requestId: 5 }])(
  "falls back to the general message and the local request id for %j",
  async (data) => {
    const { message, requestId } = await submitWithError(502, data);
    expect(message).toBe(
      `Не вдалося відправити заявку. Спробуйте ще раз або зателефонуйте нам і назвіть номер заявки: ${requestId}`,
    );
  },
);

it("shows the rate-limit message for 429", async () => {
  const { message } = await submitWithError(429, { error: "RATE_LIMITED" });
  expect(message).toBe("Забагато заявок. Спробуйте ще раз через 10 хвилин.");
});

it("pins the request id after a failed submission and replaces it after success", async () => {
  const post = vi
    .spyOn(axios, "post")
    .mockRejectedValueOnce(new AxiosError("Fixture network failure", "ERR_NETWORK"))
    .mockResolvedValue({ data: {} });
  const { result } = renderHook(() =>
    useBookingSubmission({
      reset: vi.fn(),
      setIsError: vi.fn(),
      setIsNotificationShown: vi.fn(),
      setIsPopUpShown: vi.fn(),
      resolveDeparture: () => departure,
    }),
  );
  for (let attempt = 0; attempt < 3; attempt++) await act(() => result.current.submitForm(values));
  const ids = post.mock.calls.map(([, payload]) => (payload as { requestId: string }).requestId);
  expect(ids).toHaveLength(3);
  expect(ids[1]).toBe(ids[0]);
  expect(ids[2]).not.toBe(ids[0]);
});
