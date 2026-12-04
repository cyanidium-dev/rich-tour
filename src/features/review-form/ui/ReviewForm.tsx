"use client";

import { useState } from "react";

import { cn } from "@/shared/lib";
import { AnimatedWrapper, Backdrop, fadeInAnimation, NotificationPopUp } from "@/shared/ui";

import type { ValuesReviewFormType } from "../model/schema";
import { reviewValidation } from "../model/schema";
import ReviewFieldsForm from "./ReviewFieldsForm";
import styles from "./ReviewForm.module.css";

type ReviewFormProps = {
  className?: string;
};

export default function ReviewForm({ className }: ReviewFormProps) {
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    "Спробуйте відправити відгук ще раз або зателефонуйте нам.",
  );
  const [isNotificationShown, setIsNotificationShown] = useState(false);

  const submitReview = async (values: ValuesReviewFormType) => {
    setErrorMessage("Спробуйте відправити відгук ще раз або зателефонуйте нам.");
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (!response.ok) {
      if (response.status === 429)
        setErrorMessage("Забагато відгуків. Спробуйте ще раз через 10 хвилин.");
      throw new Error("Failed to submit review");
    }
  };

  return (
    <>
      <AnimatedWrapper
        animation={fadeInAnimation({ x: 30, delay: 0.4 })}
        className="md:min-w-[23.67%]"
      >
        <h3 className="mb-7 text-24med xl:text-28med">Залиште відгук</h3>
        <ReviewFieldsForm
          honeypot
          onSubmit={submitReview}
          validationSchema={reviewValidation}
          setIsError={setIsError}
          setIsNotificationShown={setIsNotificationShown}
          className={cn(styles.form, className ?? "")}
          variant="black"
        />
      </AnimatedWrapper>
      <NotificationPopUp
        title={isError ? "На жаль, щось пішло не так" : "Дякуємо за відгук!"}
        description={
          isError ? errorMessage : "Ваша думка дуже важлива для нас і допомагає ставати ще краще."
        }
        isPopUpShown={isNotificationShown}
        setIsPopUpShown={setIsNotificationShown}
      />
      <Backdrop isVisible={isNotificationShown} onClick={() => setIsNotificationShown(false)} />
    </>
  );
}
