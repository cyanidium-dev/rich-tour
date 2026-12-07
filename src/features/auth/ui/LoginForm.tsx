"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import Link from "next/link";
import type { Dispatch, SetStateAction } from "react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";

import { useClientValue } from "@/shared/lib";
import { CustomizedInput, SubmitButton } from "@/shared/ui";

import {
  clearRememberedCredentials,
  getRememberedCredentials,
  saveRememberedCredentials,
} from "../model/rememberedCredentials";
import { loginSchema } from "../model/schemas";

export type ValuesLoginFormType = z.input<typeof loginSchema>;

const loginResponseSchema = z.object({ role: z.unknown().optional() });
const readRememberedEmail = () => getRememberedCredentials()?.email ?? null;

type LoginFormProps = {
  setIsError: Dispatch<SetStateAction<boolean>>;
  setIsNotificationShown: Dispatch<SetStateAction<boolean>>;
  setIsPopUpShown?: Dispatch<SetStateAction<boolean>>;
  setErrorMessage?: Dispatch<SetStateAction<string>>;
  className?: string;
  variant?: "red" | "black";
};

export default function LoginForm({
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  setErrorMessage,
  className = "",
  variant = "red",
}: LoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const rememberedEmail = useClientValue(readRememberedEmail, null);
  const [rememberChoice, setRememberChoice] = useState<boolean | null>(null);
  const rememberMe = rememberChoice ?? rememberedEmail !== null;

  const initialValues: ValuesLoginFormType = {
    email: "",
    password: "",
  };

  const methods = useForm<ValuesLoginFormType>({
    resolver: zodResolver(loginSchema),
    defaultValues: initialValues,
    mode: "all",
  });
  const {
    reset,
    formState: { errors, touchedFields: touched, isDirty: dirty, isValid },
  } = methods;

  useEffect(() => {
    if (rememberedEmail !== null) reset({ email: rememberedEmail, password: "" });
  }, [rememberedEmail, reset]);

  const handleRememberMeChange = (checked: boolean) => {
    setRememberChoice(checked);
    if (!checked) clearRememberedCredentials();
  };

  const submitForm = async (values: ValuesLoginFormType) => {
    try {
      setIsError(false);
      setIsNotificationShown(false);
      setIsLoading(true);

      const { data } = await axios.post<unknown>("/api/auth/login", { ...values, rememberMe });

      // Any other answer is an unknown role, as before.
      const login = loginResponseSchema.safeParse(data);
      const role = login.success ? login.data.role : undefined;
      const destination = role === "agent" ? "/agent" : role === "agency" ? "/agency" : null;
      if (!destination) throw new Error("UNKNOWN_ROLE");

      if (rememberMe) saveRememberedCredentials({ email: values.email });
      else clearRememberedCredentials();

      reset();
      setIsPopUpShown?.(false);
      window.location.assign(destination);
    } catch (error) {
      setIsError(true);
      setIsNotificationShown(true);
      const message =
        axios.isAxiosError(error) && error.response?.status === 429
          ? "Забагато спроб входу. Спробуйте ще раз через 10 хвилин."
          : axios.isAxiosError<{ error?: unknown }>(error) &&
              // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The Axios response body may be null or text despite its generic type.
              typeof error.response?.data?.error === "string"
            ? error.response.data.error
            : error instanceof Error
              ? error.message
              : "LOGIN_FAILED";
      setErrorMessage?.(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(submitForm)} className={className}>
        <div className="mb-[18px] flex w-full flex-col gap-y-5">
          <CustomizedInput
            fieldName="email"
            inputType="text"
            autoComplete="username"
            placeholder="Вкажіть email або login"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput
            fieldName="password"
            inputType="password"
            autoComplete="current-password"
            placeholder="Ваш пароль"
            errors={errors}
            touched={touched}
          />
        </div>

        <label className="mb-4 flex w-fit cursor-pointer items-center gap-2 text-12reg text-black">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => handleRememberMeChange(event.target.checked)}
            className="h-4 w-4 cursor-pointer accent-main focus-visible:outline-2 focus-visible:outline-main"
          />
          Запам’ятати мене
        </label>

        <p className="mb-4 text-center text-12reg">
          Забули пароль?{" "}
          <Link href="/auth/forgot-password" className="hover:text-main">
            Відновити
          </Link>
        </p>

        <SubmitButton
          dirty={dirty}
          isValid={isValid}
          isLoading={isLoading}
          text="Авторизуватися"
          variant={variant}
        />

        <div className="mt-4 border-t border-black pt-4">
          <Link href="/auth/sign-up" className="block text-center text-12reg hover:text-main">
            Створити новий доступ
          </Link>
        </div>
      </form>
    </FormProvider>
  );
}
