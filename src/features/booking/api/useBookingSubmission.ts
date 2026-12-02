"use client";

import axios from "axios";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { z } from "zod";

import type { BookingDepartureOption } from "@/entities/tour";

import type { BookingValues } from "../model/schemas";

type Setter<T> = Dispatch<SetStateAction<T>>;

// The fields of the booking route's error body; each is checked where it is read.
const serverErrorSchema = z.object({
  requestId: z.unknown().optional(),
  error: z.unknown().optional(),
  fields: z.unknown().optional(),
});
export function useBookingSubmission({
  reset,
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  setErrorText,
  resolveDeparture,
}: {
  reset: () => void;
  setIsError: Setter<boolean>;
  setIsNotificationShown: Setter<boolean>;
  setIsPopUpShown: Setter<boolean>;
  setErrorText?: Setter<string | null>;
  resolveDeparture?: (departureId: string) => BookingDepartureOption | undefined;
}) {
  const requestId = useRef<string | null>(null);
  const pending = useRef(false);
  const [isLoading, setIsLoading] = useState(false);
  const submitForm = async (values: BookingValues) => {
    if (pending.current) return;
    pending.current = true;
    setIsLoading(true);
    setIsError(false);
    setErrorText?.(null);
    try {
      const departure = resolveDeparture?.(values.date);
      if (!departure) throw new Error("BOOKING_DEPARTURE_UNAVAILABLE");
      requestId.current ??= crypto.randomUUID();
      await axios.post("/api/booking", {
        ...values,
        requestId: requestId.current,
        date: departure.label,
        departureId: departure.key,
        tourId: departure.crmNumber,
      });
      reset();
      setIsPopUpShown(false);
      setIsNotificationShown(true);
      requestId.current = crypto.randomUUID();
    } catch (error) {
      setIsError(true);
      const response = axios.isAxiosError(error) ? error.response : undefined;
      const parsed = serverErrorSchema.safeParse(response?.data);
      const serverError = parsed.success ? parsed.data : null;
      const id =
        typeof serverError?.requestId === "string"
          ? serverError.requestId
          : (requestId.current ?? "невідомий");
      const message =
        response?.status === 429
          ? "Забагато заявок. Спробуйте ще раз через 10 хвилин."
          : Array.isArray(serverError?.fields)
            ? [
                typeof serverError.error === "string" ? serverError.error : "VALIDATION_FAILED",
                response?.status ? `HTTP сайту: ${response.status}` : null,
                `ID бронювання: ${id}`,
                serverError.fields.join("\n"),
              ]
                .filter(Boolean)
                .join("\n\n")
            : `Не вдалося відправити заявку. Спробуйте ще раз або зателефонуйте нам і назвіть номер заявки: ${id}`;
      setErrorText?.(message);
      setIsNotificationShown(true);
      setIsPopUpShown(false);
    } finally {
      pending.current = false;
      setIsLoading(false);
    }
  };
  return { submitForm, isLoading };
}
