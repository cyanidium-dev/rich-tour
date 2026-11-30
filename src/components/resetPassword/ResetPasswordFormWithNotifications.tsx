"use client";

import { useState } from "react";

import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import Backdrop from "../shared/backdrop/Backdrop";
import ResetPasswordForm from "../shared/forms/ResetPasswordForm";
import NotificationPopUp from "../shared/pop-ups/NotificationPopUp";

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
