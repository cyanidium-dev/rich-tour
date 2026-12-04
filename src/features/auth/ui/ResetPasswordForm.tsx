"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type { z } from "zod";

import { cn } from "@/shared/lib";
import { CustomizedInput, SubmitButton } from "@/shared/ui";

import { resetPasswordSchema } from "../model/schemas";

export type ValuesResetPasswordFormType = z.input<typeof resetPasswordSchema>;

type ResetPasswordFormProps = {
  setIsError: Dispatch<SetStateAction<boolean>>;
  setIsNotificationShown: Dispatch<SetStateAction<boolean>>;
  setIsPopUpShown?: Dispatch<SetStateAction<boolean>>;
  className?: string;
  variant?: "red" | "black";
};

export default function ResetPasswordForm({
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  className = "",
  variant = "red",
}: ResetPasswordFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const initialValues = {
    password: "",
    repeatPassword: "",
  };

  const methods = useForm<ValuesResetPasswordFormType>({
    resolver: zodResolver(resetPasswordSchema),
    values: initialValues,
    mode: "all",
  });
  const {
    reset,
    formState: { errors, touchedFields: touched, isDirty: dirty, isValid },
  } = methods;
  const submitForm = async (_values: ValuesResetPasswordFormType) => {
    try {
      setIsLoading(true);
      reset();
      if (setIsPopUpShown) {
        setIsPopUpShown(false);
      }
    } catch (error) {
      setIsError(true);
      return error;
    } finally {
      setIsLoading(false);
      setIsNotificationShown(true);
    }
    return undefined;
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(submitForm)} className={cn(className)}>
        <div className="mb-[18px] flex h-full w-full flex-col gap-y-5">
          <CustomizedInput
            fieldName="password"
            inputType="password"
            placeholder="Новий пароль"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput
            fieldName="repeatPassword"
            inputType="password"
            placeholder="Підтвердити новий пароль"
            errors={errors}
            touched={touched}
          />
        </div>
        <SubmitButton
          dirty={dirty}
          isValid={isValid}
          isLoading={isLoading}
          text="Встановити пароль"
          variant={variant}
        />
        <div className="mt-4 border-t border-black pt-4">
          <Link
            href="/auth/sign-up"
            className="block text-center text-12reg transition duration-300 ease-in-out focus-visible:text-main xl:hover:text-main"
          >
            Створити новий доступ
          </Link>
        </div>
      </form>
    </FormProvider>
  );
}
