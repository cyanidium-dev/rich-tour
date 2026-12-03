"use client";

import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";

import { emptyTraveler, type BookingValues } from "./schemas";

export function useTravelers(methods: UseFormReturn<BookingValues>) {
  const { fields, append, remove } = useFieldArray({ control: methods.control, name: "travelers" });
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- useWatch без name возвращает DeepPartial; сохраняем прежнюю подписку полностью заполненной формы
  const values = useWatch({ control: methods.control }) as BookingValues;
  const resizeTravelers = (value: number | undefined) => {
    methods.setValue("travelersQty", value === undefined || Number.isNaN(value) ? null : value, {
      shouldTouch: true,
      shouldDirty: true,
      shouldValidate: true,
    });
    if (!value || !Number.isInteger(value) || value < 1) return;
    const count = Math.min(value, 50);
    const travelers = methods.getValues("travelers");
    if (count > travelers.length)
      append(Array.from({ length: count - travelers.length }, emptyTraveler));
    else if (count < travelers.length)
      remove(Array.from({ length: travelers.length - count }, (_, i) => count + i));
  };
  return { fields, remove, values, resizeTravelers };
}
