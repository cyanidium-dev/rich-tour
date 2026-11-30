"use client";

import { useEffect, useState } from "react";

import { MainButton } from "@/shared/ui";
import type { Tour } from "@/entities/tour";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import Booking from "./Booking";

interface BookingWithButtonProps {
  buttonStyles?: string;
  tour: Tour;
  forceOpen?: boolean;
  onForceOpenHandled?: () => void;
  initialDate?: string | null;
  companyName: string | undefined;
  email: string | undefined;
  phone: string | undefined;
}

export default function BookingWithButton({
  tour,
  buttonStyles = "",
  forceOpen,
  onForceOpenHandled,
  initialDate,
  ...userData
}: BookingWithButtonProps) {
  const [isPopUpShown, setIsPopUpShown] = useState(false);
  const [calendarBookingSession, setCalendarBookingSession] = useState(0);
  useEffect(() => {
    if (forceOpen) {
      setCalendarBookingSession((session) => session + 1);
      setIsPopUpShown(true);
      onForceOpenHandled?.();
    }
  }, [forceOpen, onForceOpenHandled]);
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
