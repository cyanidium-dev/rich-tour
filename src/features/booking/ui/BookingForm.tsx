"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Dispatch, SetStateAction } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { cn } from "@/shared/lib";
import { SubmitButton } from "@/shared/ui";
import { getBookingDepartureOptions, type TourDepartures } from "@/entities/tour";

import { useBookingSubmission } from "../api/useBookingSubmission";
import { bookingSchema, emptyTraveler, type BookingValues } from "../model/schemas";
import { useTravelers } from "../model/useTravelers";
import { BookingDateSelect, BookingTravelerCount } from "./BookingFields";
import CustomizedInput from "./BookingInput";
import PassengerSection from "./PassengerSection";

export type { TravelerInfo } from "../model/schemas";
export type ValuesBookingFormType = BookingValues;
type BookingFormProps = {
  setIsError: Dispatch<SetStateAction<boolean>>;
  setIsNotificationShown: Dispatch<SetStateAction<boolean>>;
  setIsPopUpShown: Dispatch<SetStateAction<boolean>>;
  tourDepartures: TourDepartures;
  className?: string;
  variant?: "red" | "black";
  setErrorText: Dispatch<SetStateAction<string | null>>;
  initialDate?: (string | null) | undefined;
  initialDepartureId?: string;
  companyName: string | undefined;
  email: string | undefined;
  phone: string | undefined;
};
export default function BookingForm({
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  tourDepartures,
  setErrorText,
  className = "",
  variant = "red",
  initialDate,
  initialDepartureId,
  companyName = "",
  email = "",
  phone = "",
}: BookingFormProps) {
  const selectOptions = getBookingDepartureOptions(tourDepartures);
  const initialDeparture =
    selectOptions.find((option) =>
      initialDate
        ? option.label === initialDate && option.key === initialDepartureId
        : option.key === initialDepartureId,
    ) ?? selectOptions.find((option) => option.label === initialDate);
  const methods = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    mode: "onChange",
    defaultValues: {
      date: initialDeparture?.key ?? selectOptions[0]?.key ?? "",
      travelersQty: null,
      companyName: companyName,
      website: "",
      email: email,
      phone: phone,
      message: "",
      travelers: [emptyTraveler()],
    },
  });
  const { fields, remove, values, resizeTravelers } = useTravelers(methods);
  const setFieldValue = (name: "date" | "travelersQty", value: string | number | null) =>
    methods.setValue(name, value, { shouldDirty: true, shouldValidate: true });
  const { submitForm, isLoading } = useBookingSubmission({
    reset: () => methods.reset(),
    setIsError,
    setIsNotificationShown,
    setIsPopUpShown,
    setErrorText,
    resolveDeparture: (departureId) => selectOptions.find((option) => option.key === departureId),
  });
  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(submitForm)} className={cn(className)}>
        <input
          {...methods.register("website")}
          className="absolute -left-[10000px] h-px w-px"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <div className="mb-[18px] flex h-full w-full flex-col gap-y-5">
          <BookingDateSelect
            options={selectOptions}
            value={values.date}
            onChange={(value) => setFieldValue("date", value)}
          />
          {methods.formState.errors.date && (
            <p role="alert" className="mt-1 ml-2 text-9reg text-red">
              {methods.formState.errors.date.message}
            </p>
          )}
          <BookingTravelerCount
            value={values.travelersQty ?? undefined}
            onChange={resizeTravelers}
          />
          {(methods.formState.touchedFields.travelersQty || methods.formState.isSubmitted) &&
            methods.formState.errors.travelersQty && (
              <p className="mt-1 ml-2 text-9reg text-red">
                {methods.formState.errors.travelersQty?.message}
              </p>
            )}
          <PassengerSection fields={fields} remove={remove} />

          <p className="text-10reg text-main xl:text-12reg">
            <span className="text-10semi xl:text-12semi">Передні місця</span> у автобусі (місця з 5
            по 20) сплачується додатково 10€
          </p>

          {companyName && (
            <CustomizedInput
              fieldName="companyName"
              inputType="text"
              placeholder="Назва агенції"
              fieldFontSize="text-10reg lg:text-12reg"
            />
          )}

          <CustomizedInput
            fieldName="email"
            inputType="email"
            placeholder="Email, на який буде приходити інформація"
            fieldFontSize="text-10reg lg:text-12reg"
          />
          <CustomizedInput
            fieldName="phone"
            inputType="tel"
            placeholder="Номер телефону"
            mask="phone"
            fieldFontSize="text-10reg lg:text-12reg"
          />
          <CustomizedInput
            fieldName="message"
            as="textarea"
            placeholder="Додаткове повідомлення"
            fieldFontSize="text-10reg lg:text-12reg"
          />
        </div>

        <SubmitButton isLoading={isLoading} text="Забронювати" variant={variant} />
      </form>
    </FormProvider>
  );
}
