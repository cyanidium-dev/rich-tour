"use client";

import { useState } from "react";

import { AnimatedWrapper, Backdrop, fadeInAnimation, NotificationPopUp } from "@/shared/ui";
import { ForgotPasswordForm } from "@/features/auth";

export default function ForgotPasswordFormWithNotifications() {
  const [isError, setIsError] = useState(false);
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  return (
    <>
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30, delay: 0.8 })}
        className="mx-auto max-w-[385px] sm:max-w-[280px]"
      >
        <ForgotPasswordForm
          setIsError={setIsError}
          setIsNotificationShown={setIsNotificationShown}
        />
      </AnimatedWrapper>

      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Успішно!"}
        description={
          isError
            ? "Даний email незареєстрований в системі"
            : "На вашу електронну адресу відправлений лист."
        }
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />
      <Backdrop isVisible={isNotificationShown} onClick={() => setIsNotificationShown(false)} />
    </>
  );
}
