"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type { z } from "zod";

import { cn } from "@/shared/lib";
import { CustomizedInput, SubmitButton } from "@/shared/ui";

import { changePasswordSchema } from "../model/schemas";

export type ValuesChangePasswordFormType = z.input<typeof changePasswordSchema>;

type ChangePasswordFormProps = {
  setIsError: Dispatch<SetStateAction<boolean>>;
  setIsNotificationShown: Dispatch<SetStateAction<boolean>>;
  setIsPopUpShown?: Dispatch<SetStateAction<boolean>>;
  setErrorMessage?: Dispatch<SetStateAction<string>>;
  className?: string | undefined;
  variant?: "red" | "black";
};

export default function ChangePasswordForm({
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  setErrorMessage,
  className = "",
  variant = "red",
}: ChangePasswordFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const initialValues = {
    currentPassword: "",
    password: "",
    repeatPassword: "",
  };

  const methods = useForm<ValuesChangePasswordFormType>({
    resolver: zodResolver(changePasswordSchema),
    values: initialValues,
    mode: "all",
  });
  const {
    reset,
    formState: { errors, touchedFields: touched, isDirty: dirty, isValid },
  } = methods;
  const submitForm = async (values: ValuesChangePasswordFormType) => {
    try {
      setIsError(false);
      setIsLoading(true);

      await axios.post(
        "/api/auth/change-password",
        {
          currentPassword: values.currentPassword,
          password: values.password,
        },
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      reset();
      setIsPopUpShown?.(false);
    } catch (error) {
      setIsError(true);
      setErrorMessage?.(
        axios.isAxiosError(error) && error.response?.status === 429
          ? "Забагато спроб входу. Спробуйте ще раз через 10 хвилин."
          : axios.isAxiosError<{ error?: unknown }>(error) &&
              // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The Axios response body may be null or text despite its generic type.
              typeof error.response?.data?.error === "string"
            ? error.response.data.error
            : "Спробуйте відправити форму ще раз або зателефонуйте нам.",
      );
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
            fieldName="currentPassword"
            inputType="password"
            autoComplete="current-password"
            placeholder="Поточний пароль"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput
            fieldName="password"
            inputType="password"
            autoComplete="new-password"
            placeholder="Новий пароль"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput
            fieldName="repeatPassword"
            inputType="password"
            autoComplete="new-password"
            placeholder="Повторіть новий пароль"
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
      </form>
    </FormProvider>
  );
}
