"use client";

import { useState } from "react";

import { AnimatedWrapper, Backdrop, fadeInAnimation, NotificationPopUp } from "@/shared/ui";
import { ResetPasswordForm } from "@/features/auth";

export default function ForgotPasswordFormWithNotifications() {
  const [isError, setIsError] = useState(false);
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  return (
    <>
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30, delay: 0.8 })}
        className="mx-auto max-w-[385px] sm:max-w-[280px]"
      >
        <ResetPasswordForm
          setIsError={setIsError}
          setIsNotificationShown={setIsNotificationShown}
        />
      </AnimatedWrapper>
      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Успішно!"}
        description={isError ? "Спробуйте відправити ще раз" : "Ваш пароль змінено"}
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />
      <Backdrop isVisible={isNotificationShown} onClick={() => setIsNotificationShown(false)} />
    </>
  );
}
