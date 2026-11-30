"use client";
import Link from "next/link";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dispatch, SetStateAction, useState } from "react";
import { forgotPasswordSchema } from "../model/schemas";
import { CustomizedInput } from "@/shared/ui";
import { SubmitButton } from "@/shared/ui";

export type ValuesForgotPasswordFormType = z.input<typeof forgotPasswordSchema>;

interface ForgotPasswordFormProps {
  setIsError: Dispatch<SetStateAction<boolean>>;
  setIsNotificationShown: Dispatch<SetStateAction<boolean>>;
  setIsPopUpShown?: Dispatch<SetStateAction<boolean>>;
  className?: string;
  variant?: "red" | "black";
}

export default function ForgotPasswordForm({
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  className = "",
  variant = "red",
}: ForgotPasswordFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const initialValues = {
    email: "",
  };

  const methods = useForm<ValuesForgotPasswordFormType>({
    resolver: zodResolver(forgotPasswordSchema),
    values: initialValues,
    mode: "all",
  });
  const {
    reset,
    formState: { errors, touchedFields: touched, isDirty: dirty, isValid },
  } = methods;
  const submitForm = async (values: ValuesForgotPasswordFormType) => {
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
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(submitForm)} className={`${className}`}>
        <div className="mb-[18px] flex h-full w-full flex-col gap-y-5">
          <CustomizedInput
            fieldName="email"
            inputType="email"
            placeholder="Вкажіть email"
            errors={errors}
            touched={touched}
          />
        </div>
        <SubmitButton
          dirty={dirty}
          isValid={isValid}
          isLoading={isLoading}
          text="Відновити пароль"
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
