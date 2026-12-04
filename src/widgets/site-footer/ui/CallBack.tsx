"use client";

import { useState } from "react";

import { cn } from "@/shared/lib";
import { Backdrop, NotificationPopUp } from "@/shared/ui";
import { CallBackForm } from "@/features/callback-request";

import styles from "./CallBack.module.css";

type CallBackProps = {
  className?: string;
};

export default function CallBack({ className }: CallBackProps) {
  const [isError, setIsError] = useState(false);
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  return (
    <>
      <CallBackForm
        setIsError={setIsError}
        setIsNotificationShown={setIsNotificationShown}
        className={cn(styles.form, className ?? "")}
        fieldsClassName="flex flex-col w-full gap-y-2 mb-[18px]"
      />
      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Дякуємо за повідомлення!"}
        description={
          isError
            ? "Спробуйте відправити форму ще раз або зателефонуйте нам."
            : "Наш менеджер скоро зв'яжеться з вами."
        }
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />
      <Backdrop isVisible={isNotificationShown} onClick={() => setIsNotificationShown(false)} />
    </>
  );
}
