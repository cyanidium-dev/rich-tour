"use client";

import { useState } from "react";

import { cn } from "@/shared/lib";
import { Backdrop, NotificationPopUp } from "@/shared/ui";
import { CallBackForm, type ValuesCallBackFormType } from "@/features/callback-request";

import styles from "./CallBack.module.css";

type CallBackProps = {
  className?: string;
};

const defaultErrorMessage = "Спробуйте відправити форму ще раз або зателефонуйте нам.";
const rateLimitMessage = "Забагато заявок. Спробуйте ще раз через 10 хвилин.";

export default function CallBack({ className }: CallBackProps) {
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState(defaultErrorMessage);
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  const submitCallback = async (values: ValuesCallBackFormType) => {
    setErrorMessage(defaultErrorMessage);
    const response = await fetch("/api/callback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (!response.ok) {
      if (response.status === 429) setErrorMessage(rateLimitMessage);
      throw new Error("Failed to send callback request");
    }
  };

  return (
    <>
      <CallBackForm
        honeypot
        onSubmit={submitCallback}
        setIsError={setIsError}
        setIsNotificationShown={setIsNotificationShown}
        className={cn(styles.form, className ?? "")}
        fieldsClassName="flex flex-col w-full gap-y-2 mb-[18px]"
      />
      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Дякуємо за повідомлення!"}
        description={isError ? errorMessage : "Наш менеджер скоро зв'яжеться з вами."}
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />
      <Backdrop isVisible={isNotificationShown} onClick={() => setIsNotificationShown(false)} />
    </>
  );
}
