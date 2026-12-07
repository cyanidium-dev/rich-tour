"use client";

import type { Variants } from "framer-motion";
import type { PropsWithChildren } from "react";

import { motionTags, type MotionTag } from "@/shared/ui";

type AnimatedSwitchProps = {
  as?: MotionTag;
  className?: string;
  animation?: Variants;
} & PropsWithChildren;

const defaultSwap: Variants = {
  hidden: { opacity: 0, scale: 1.02 },
  visible: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.99 },
};

export default function AnimatedSwitch({
  as = "div",
  className = "",
  animation = defaultSwap,
  children,
}: AnimatedSwitchProps) {
  const MotionComponent = motionTags[as];

  return (
    <MotionComponent
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={animation}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={className}
    >
      {children}
    </MotionComponent>
  );
}
