"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type { z } from "zod";

import { CustomizedInput, SubmitButton } from "@/shared/ui";

import { signUpSchema } from "../model/schemas";

export type ValuesSignUpFormType = z.input<typeof signUpSchema>;

interface SignUpFormProps {
  setIsError: Dispatch<SetStateAction<boolean>>;
  setIsNotificationShown: Dispatch<SetStateAction<boolean>>;
  setIsPopUpShown?: Dispatch<SetStateAction<boolean>>;
  setErrorMessage?: Dispatch<SetStateAction<string>>;
  className?: string;
  variant?: "red" | "black";
}

const normalizeMaskedValue = (value: string) => value.replace(/_/g, "").trim();

export default function SignUpForm({
  setIsError,
  setIsNotificationShown,
  setIsPopUpShown,
  setErrorMessage,
  className = "",
  variant = "red",
}: SignUpFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const initialValues: ValuesSignUpFormType = {
    email: "",
    companyName: "",
    legalCompanyName: "",
    phone: "",
    edrpou: "",
    city: "",
    taxForm: "fop",
    password: "",
    site: "",
    website: "",
  };

  const methods = useForm<ValuesSignUpFormType>({
    resolver: zodResolver(signUpSchema),
    values: initialValues,
    mode: "all",
  });
  const {
    reset,
    formState: { errors, touchedFields: touched, isDirty: dirty, isValid },
  } = methods;
  const submitForm = async (values: ValuesSignUpFormType) => {
    try {
      setIsError(false);
      setIsNotificationShown(false);
      setIsLoading(true);

      const payload: ValuesSignUpFormType = {
        ...values,
        edrpou: normalizeMaskedValue(values.edrpou),
        phone: normalizeMaskedValue(values.phone),
      };

      await axios.post("/api/auth/sign-up", payload, {
        headers: { "Content-Type": "application/json" },
      });

      reset();
      setIsNotificationShown(true);

      setTimeout(() => {
        setIsPopUpShown?.(false);
        router.push("/auth/sign-in");
      }, 1500);
    } catch (error) {
      setIsError(true);
      setErrorMessage?.(
        axios.isAxiosError(error) && error.response?.status === 429
          ? "Забагато спроб реєстрації. Спробуйте ще раз через 10 хвилин."
          : "Спробуйте відправити форму ще раз",
      );
      setIsNotificationShown(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(submitForm)} className={className}>
        <input
          {...methods.register("website")}
          className="absolute -left-[10000px] h-px w-px"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <div className="mb-6 grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2 xl:gap-x-[45px]">
          <CustomizedInput
            fieldName="email"
            inputType="email"
            placeholder="Email*"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput
            fieldName="password"
            inputType="password"
            placeholder="Пароль*"
            errors={errors}
            touched={touched}
          />

          <CustomizedInput
            fieldName="companyName"
            placeholder="Повна назва компанії*"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput
            fieldName="legalCompanyName"
            placeholder="Юридична назва компанії*"
            errors={errors}
            touched={touched}
          />

          <CustomizedInput
            fieldName="phone"
            inputType="tel"
            mask="phone"
            placeholder="Телефон*"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput
            fieldName="edrpou"
            mask="edrpou"
            placeholder="ЄДРПОУ*"
            errors={errors}
            touched={touched}
          />

          <CustomizedInput
            fieldName="city"
            placeholder="Місто*"
            errors={errors}
            touched={touched}
          />
          <CustomizedInput fieldName="site" placeholder="Сайт" errors={errors} touched={touched} />

          <CustomizedInput fieldName="taxForm" as="select" errors={errors} touched={touched}>
            <option value="fop">ФОП</option>
            <option value="tov">ТОВ</option>
            <option value="other">Інше</option>
          </CustomizedInput>

          <div className="flex flex-col gap-3 md:col-start-2">
            <SubmitButton
              dirty={dirty}
              isValid={isValid}
              isLoading={isLoading}
              text="Зареєструватися"
              variant={variant}
              className="w-full"
            />

            <p className="text-center text-12reg">
              Уже маєте аккаунт?{" "}
              <Link href="/auth/sign-in" className="underline hover:text-main">
                Вхід
              </Link>
            </p>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
