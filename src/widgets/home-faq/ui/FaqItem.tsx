"use client";

import { useState } from "react";

import AnimatedListItem from "@/components/shared/animation/AnimatedListItem";
import ArrowInCircleIcon from "@/components/shared/icons/ArrowInCircleIcon";

interface FaqItemProps {
  faqItem: {
    title: string;
    text: string;
  };
}

export default function FaqItem({ faqItem }: FaqItemProps) {
  const [isShownMore, setIsShownMore] = useState(false);
  const toggleShowMore = () => setIsShownMore(!isShownMore);

  const { title, text } = faqItem;

  return (
    <AnimatedListItem
      onClick={toggleShowMore}
      className="laptop:px-[50px] cursor-pointer rounded-[8px] px-[27px] py-[18px] shadow-card lg:px-10"
    >
      <div className={`flex items-center`}>
        <h3 className="max-w-[calc(100%-38px-12px)] text-14semi xl:text-20semi">{title}</h3>
        <ArrowInCircleIcon
          isShownMore={isShownMore}
          className={`${
            isShownMore ? "text-main" : "text-black"
          } ml-auto block size-[38px] origin-center transition duration-500 ease-in-out will-change-transform backface-hidden focus-visible:text-main xl:hover:text-main`}
        />
      </div>
      <div
        className={`grid transition-[grid-template-rows] duration-700 ${
          isShownMore ? "grid-rows-[1fr] ease-in" : "grid-rows-[0fr] ease-out"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <p className="pt-[18px] whitespace-pre-line xl:pt-6">{text}</p>
        </div>
      </div>
    </AnimatedListItem>
  );
}
