"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type Dispatch, type SetStateAction } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { CustomizedInput, SubmitButton } from "@/shared/ui";

import type { reviewValidation, ValuesReviewFormType } from "../model/schema";

export type { ValuesReviewFormType } from "../model/schema";

type ReviewFieldsFormProps = {
  setIsError: Dispatch<SetStateAction<boolean>>;
  setIsNotificationShown: Dispatch<SetStateAction<boolean>>;
  setIsPopUpShown?: Dispatch<SetStateAction<boolean>>;
  className?: string;
  variant?: "red" | "black";
  fieldsClassName?: string;
  onSubmit?: (values: ValuesReviewFormType) => Promise<void>;
  validationSchema: typeof reviewValidation;
  honeypot?: boolean;
};

export default function ReviewFieldsForm({
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  className = "",
  variant = "red",
  fieldsClassName = "flex flex-col w-full h-full gap-y-5 mb-[18px]",
  onSubmit,
  validationSchema,
  honeypot = false,
}: ReviewFieldsFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const methods = useForm<ValuesReviewFormType & { website?: string | undefined }>({
    resolver: zodResolver(validationSchema),
    defaultValues: { name: "", phone: "", message: "", ...(honeypot ? { website: "" } : {}) },
    mode: "onChange",
  });

  const submitForm = async (values: ValuesReviewFormType) => {
    try {
      setIsLoading(true);
      setIsError(false);
      await onSubmit?.(values);
      methods.reset();
      setIsPopUpShown?.(false);
      setIsNotificationShown(true);
    } catch {
      setIsError(true);
      setIsNotificationShown(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormProvider {...methods}>
      <form className={className} onSubmit={methods.handleSubmit(submitForm)}>
        {honeypot && (
          <input
            {...methods.register("website")}
            className="absolute -left-[10000px] h-px w-px"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
        )}
        <div className={fieldsClassName}>
          <CustomizedInput fieldName="name" placeholder="Ім’я" />
          <CustomizedInput
            fieldName="phone"
            inputType="tel"
            placeholder="Номер телефону"
            mask="phone"
          />
          <CustomizedInput fieldName="message" as="textarea" placeholder="Повідомлення" />
        </div>
        <SubmitButton isLoading={isLoading} text="Відправити" variant={variant} />
      </form>
    </FormProvider>
  );
}
