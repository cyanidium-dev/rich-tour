// import { faqList } from "./mockedData";
import type { ComponentProps } from "react";

import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { listVariants } from "@/components/shared/animation/animationVariants";

import FaqItem from "./FaqItem";

export default function FaqList({
  items,
}: {
  items: ComponentProps<typeof FaqItem>["faqItem"][] | null | undefined;
}) {
  if (!items || !items.length) {
    return null;
  }

  return (
    <AnimatedWrapper
      as="ul"
      animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
      className="flex flex-col gap-y-4 xl:gap-y-5"
    >
      {items.map((faqItem, idx) => (
        <FaqItem key={idx} faqItem={faqItem} />
      ))}
    </AnimatedWrapper>
  );
}
