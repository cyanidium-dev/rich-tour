"use client";

import { useState } from "react";

import { AnimatedWrapper, fadeInAnimation, MainButton } from "@/shared/ui";
import type { Tour } from "@/entities/tour";

import Booking from "./Booking";

type BookingWithButtonProps = {
  buttonStyles?: string;
  tour: Tour;
  openRequest?: number | undefined;
  initialDate?: string | null;
  companyName: string | undefined;
  email: string | undefined;
  phone: string | undefined;
};

export default function BookingWithButton({
  tour,
  buttonStyles = "",
  openRequest,
  initialDate,
  ...userData
}: BookingWithButtonProps) {
  const [isPopUpShown, setIsPopUpShown] = useState(openRequest !== undefined);
  const [calendarBookingSession, setCalendarBookingSession] = useState(0);
  const [handledRequest, setHandledRequest] = useState(openRequest);
  if (openRequest !== handledRequest) {
    setHandledRequest(openRequest);
    if (openRequest !== undefined) {
      setCalendarBookingSession((session) => session + 1);
      setIsPopUpShown(true);
    }
  }
  return (
    <>
      <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.4 })}>
        <MainButton onClick={() => setIsPopUpShown(true)} className={buttonStyles}>
          Забронювати
        </MainButton>
      </AnimatedWrapper>
      <Booking
        key={calendarBookingSession}
        isPopUpShown={isPopUpShown}
        setIsPopUpShown={setIsPopUpShown}
        tour={tour}
        initialDate={initialDate}
        {...userData}
      />
    </>
  );
}
