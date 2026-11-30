"use client";

import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";

import type { Tour } from "@/entities/tour";
import { BookingForm } from "@/features/booking";
import Backdrop from "@/components/shared/backdrop/Backdrop";
import BookingFormModal from "@/components/shared/modals/BookingFormModal";
import NotificationPopUp from "@/components/shared/pop-ups/NotificationPopUp";

interface BookingProps {
  tour: Tour;
  isPopUpShown: boolean;
  setIsPopUpShown: Dispatch<SetStateAction<boolean>>;
  initialDate?: string | null;
  companyName: string | undefined;
  email: string | undefined;
  phone: string | undefined;
}

export default function Booking({
  tour,
  isPopUpShown,
  setIsPopUpShown,
  initialDate,
  ...userData
}: BookingProps) {
  const [isError, setIsError] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  const { title, tourDepartures } = tour;

  return (
    <>
      <BookingFormModal isPopUpShown={isPopUpShown} setIsPopUpShown={setIsPopUpShown}>
        <div className="mb-5 flex items-center gap-x-[18px]">
          <p className="text-14reg xl:text-16reg">Назва туру:</p>
          <h4 className="w-[calc(100%-82px-18px)] text-14semi xl:w-[calc(100%-94px-18px)] xl:text-16semi">
            {title}
          </h4>
        </div>
        <BookingForm
          key={`${tour.selectedDepartureId}:${initialDate ?? ""}`}
          setIsError={setIsError}
          setIsNotificationShown={setIsNotificationShown}
          setIsPopUpShown={setIsPopUpShown}
          tourDepartures={tourDepartures}
          initialDepartureId={tour.selectedDepartureId}
          setErrorText={setErrorText}
          initialDate={initialDate}
          {...userData}
        />
      </BookingFormModal>
      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Дякуємо за бронювання!"}
        description={
          isError
            ? (errorText ?? "Спробуйте відправити форму ще раз або зателефонуйте нам.")
            : "Менеджер скоро зв’яжеться з вами і ми зможемо обговорити деталі"
        }
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />
      <Backdrop
        isVisible={isNotificationShown || isPopUpShown}
        onClick={() => {
          setIsNotificationShown(false);
          setIsPopUpShown(false);
        }}
      />
    </>
  );
}
