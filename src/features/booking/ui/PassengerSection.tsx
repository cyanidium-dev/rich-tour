"use client";

import { useEffect, useState } from "react";
import {
  useFormContext,
  useWatch,
  type FieldArrayWithId,
  type FieldPath,
  type FieldPathValue,
  type UseFieldArrayRemove,
} from "react-hook-form";

import { cn } from "@/shared/lib";
import { IconButton, TrashIcon } from "@/shared/ui";

import { insuranceCodeNotice, needsInsuranceCode } from "../model/insurance";
import type { BookingValues } from "../model/schemas";
import { BookingCheckbox } from "./BookingFields";
import CustomizedInput from "./BookingInput";

export default function PassengerSection({
  fields,
  remove,
}: {
  fields: FieldArrayWithId<BookingValues, "travelers">[];
  remove: UseFieldArrayRemove;
}) {
  const { control, setValue, trigger, formState } = useFormContext<BookingValues>();
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- useWatch без name возвращает DeepPartial; сохраняем прежнюю подписку полностью заполненной формы
  const values = useWatch({ control }) as BookingValues;
  useEffect(() => {
    values.travelers.forEach((traveler, index) => {
      if (!needsInsuranceCode(traveler) && traveler.identificationCode)
        setValue(`travelers.${index}.identificationCode`, "", { shouldDirty: true });
    });
    // A change to any traveler can satisfy or invalidate the whole group's requirement.
    void trigger("travelers");
  }, [values.travelers, setValue, trigger]);
  const hasInsuredAdults = values.travelers.some(needsInsuranceCode);
  const insuranceError = formState.errors.travelers?.root?.message;
  const [focusedTravelerIndex, setFocusedTravelerIndex] = useState<number | null>(null);
  // fields and the watched values describe the same travelers; reading a missing one threw a TypeError before.
  const travelerAt = (index: number) => {
    const traveler = values.travelers[index];
    if (!traveler) throw new TypeError(`Missing values for traveler ${index}`);
    return traveler;
  };
  const setFieldValue = <Name extends FieldPath<BookingValues>>(
    name: Name,
    value: FieldPathValue<BookingValues, Name>,
  ) =>
    setValue(name, value, {
      shouldDirty: true,
      shouldValidate: true,
    });
  return (
    <>
      {" "}
      <div className="flex flex-col gap-y-4">
        {fields.map((traveler, index) => (
          <div
            key={traveler.id}
            className={cn(
              "flex gap-x-[6px] lg:gap-x-3",
              index === focusedTravelerIndex && "lg:rounded-md lg:border lg:border-black lg:p-5",
            )}
          >
            <div className="flex w-[calc(100%-6px-24px)] flex-col gap-y-4 lg:w-full">
              <div className="flex flex-col gap-y-4 lg:flex-row lg:gap-x-3">
                <div className="flex gap-x-3">
                  <p
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-md border border-black text-16med lg:w-[43px]",
                      index === focusedTravelerIndex && "lg:hidden",
                    )}
                  >
                    {index + 1}
                  </p>
                  <CustomizedInput
                    fieldName={`travelers.${index}.surname`}
                    placeholder="Прізвище латиницею"
                    labelClassName="w-[calc(100%-40px-12px-2px)] lg:w-[296px]"
                    onFocus={() => setFocusedTravelerIndex(index)}
                    fieldFontSize="text-10reg lg:text-12reg"
                  />
                </div>
                <CustomizedInput
                  fieldName={`travelers.${index}.name`}
                  placeholder="Ім’я латиницею"
                  onFocus={() => setFocusedTravelerIndex(index)}
                  labelClassName={cn(
                    index === focusedTravelerIndex ? "lg:w-[276px]" : "lg:w-[269px]",
                  )}
                  fieldFontSize="text-10reg lg:text-12reg"
                />
              </div>
              {focusedTravelerIndex === index && (
                <>
                  <div className="flex flex-col gap-x-3 gap-y-4 lg:flex-row">
                    <CustomizedInput
                      fieldName={`travelers.${index}.phone`}
                      placeholder="Номер телефону"
                      mask="phone"
                      inputType="tel"
                      onFocus={() => setFocusedTravelerIndex(index)}
                      labelClassName="lg:w-[296px]"
                      fieldFontSize="text-10reg lg:text-12reg"
                    />
                    <CustomizedInput
                      fieldName={`travelers.${index}.passport`}
                      placeholder="AA123456"
                      mask="passport"
                      onFocus={() => setFocusedTravelerIndex(index)}
                      labelClassName="lg:w-[276px]"
                      fieldFontSize="text-10reg lg:text-12reg"
                      disabled={travelerAt(index).passportInProgress}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
                        setFieldValue(`travelers.${index}.passport`, cleaned);
                      }}
                    />
                  </div>
                  <div className="flex flex-col gap-x-3 gap-y-4 lg:flex-row">
                    <CustomizedInput
                      fieldName={`travelers.${index}.birthDate`}
                      placeholder="Дата народження"
                      mask="date"
                      onFocus={() => setFocusedTravelerIndex(index)}
                      labelClassName="lg:w-[145px]"
                      fieldFontSize="text-10reg lg:text-12reg"
                    />
                    <CustomizedInput
                      fieldName={`travelers.${index}.passportExpiration`}
                      placeholder="Закінчення дії паспорта"
                      mask="date"
                      onFocus={() => setFocusedTravelerIndex(index)}
                      labelClassName="lg:w-[208px]"
                      fieldFontSize="text-10reg lg:text-12reg"
                      disabled={travelerAt(index).passportInProgress}
                    />
                    <CustomizedInput
                      fieldName={`travelers.${index}.boardingCity`}
                      placeholder="Місто посадки"
                      onFocus={() => setFocusedTravelerIndex(index)}
                      labelClassName="lg:w-[207px]"
                      fieldFontSize="text-10reg lg:text-12reg"
                    />
                  </div>
                  <div className="flex flex-col gap-x-6 gap-y-4 lg:flex-row">
                    <BookingCheckbox
                      isSelected={travelerAt(index).insurance}
                      onChange={(value) => {
                        setFieldValue(`travelers.${index}.insurance`, value);
                      }}
                    >
                      Страховка
                    </BookingCheckbox>
                    <BookingCheckbox
                      isSelected={travelerAt(index).frontSeats}
                      onChange={(value) => {
                        setFieldValue(`travelers.${index}.frontSeats`, value);
                      }}
                    >
                      Передні місця
                    </BookingCheckbox>
                    <BookingCheckbox
                      emphasized
                      isSelected={travelerAt(index).passportInProgress}
                      onChange={(value) => {
                        setFieldValue(`travelers.${index}.passportInProgress`, value);
                        if (value) {
                          setFieldValue(`travelers.${index}.passport`, "");
                          setFieldValue(`travelers.${index}.passportExpiration`, "");
                        }
                      }}
                    >
                      Паспорт виготовляється
                    </BookingCheckbox>
                  </div>
                  {needsInsuranceCode(travelerAt(index)) && (
                    <CustomizedInput
                      fieldName={`travelers.${index}.identificationCode`}
                      placeholder="Ідентифікаційний код"
                      mask="identificationCode"
                      inputMode="numeric"
                      inlineError
                      onFocus={() => setFocusedTravelerIndex(index)}
                      labelClassName="lg:max-w-[296px]"
                      fieldFontSize="text-10reg lg:text-12reg"
                    />
                  )}
                </>
              )}
            </div>
            {values.travelers.length > 1 && (
              <IconButton
                handleClick={() => {
                  if (values.travelers.length <= 1) return;
                  setFocusedTravelerIndex(null);
                  remove(index);
                  setFieldValue("travelersQty", values.travelers.length - 1);
                }}
                className="h-[38px]"
              >
                <TrashIcon className="size-6" />
              </IconButton>
            )}
          </div>
        ))}
      </div>
      {hasInsuredAdults && (
        <p className="text-10reg text-main lg:text-12reg">{insuranceCodeNotice}</p>
      )}
      {formState.isSubmitted && insuranceError && (
        <p role="alert" className="text-10reg text-red lg:text-12reg">
          {insuranceError}
        </p>
      )}
    </>
  );
}
