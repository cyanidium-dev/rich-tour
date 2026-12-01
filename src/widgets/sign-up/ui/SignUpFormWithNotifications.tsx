"use client";

import { useState } from "react";

import { AnimatedWrapper, Backdrop, fadeInAnimation, NotificationPopUp } from "@/shared/ui";
import { SignUpForm } from "@/features/auth";

export default function SignUpFormWithNotifications() {
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("Спробуйте відправити форму ще раз");
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  return (
    <>
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30, delay: 0.4 })}
        className="mx-auto max-w-[489px] md:max-w-[569px]"
      >
        <SignUpForm
          setIsError={setIsError}
          setIsNotificationShown={setIsNotificationShown}
          setErrorMessage={setErrorMessage}
        />
      </AnimatedWrapper>
      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Успішно!"}
        description={isError ? errorMessage : "Дякуємо за реєстрацію!"}
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />
      <Backdrop isVisible={isNotificationShown} onClick={() => setIsNotificationShown(false)} />
    </>
  );
}
