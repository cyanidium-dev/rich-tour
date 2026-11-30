"use client";

import { useState } from "react";

import { AnimatedWrapper, Backdrop, NotificationPopUp } from "@/shared/ui";
import type { ValuesAgencyInfoFormType } from "@/features/profile-edit";
import { AgencyInfoForm } from "@/features/profile-edit";

interface Props {
  initialData: ValuesAgencyInfoFormType;
  className?: string;
}

export default function AgencyInfoFormWithNotifications({ initialData, className }: Props) {
  const [isError, setIsError] = useState(false);
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  return (
    <>
      <AnimatedWrapper className="w-full xl:w-[49.1%]">
        <AgencyInfoForm
          initialValues={initialData}
          setIsError={setIsError}
          setIsNotificationShown={setIsNotificationShown}
          className={className}
        />
      </AnimatedWrapper>

      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Дякуємо за оновлення!"}
        description={isError ? "Спробуйте відправити форму ще раз." : "Інформація успішно змінена."}
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />

      <Backdrop isVisible={isNotificationShown} onClick={() => setIsNotificationShown(false)} />
    </>
  );
}
