"use client";

import type { Variants } from "framer-motion";
import type { PropsWithChildren } from "react";

import { fadeInAnimation } from "./animationVariants";
import { motionTags, type MotionTag } from "./motionTags";

type AnimatedWrapperProps = {
  as?: MotionTag;
  className?: string | undefined;
  animation?: Variants | undefined;
  viewport?: { once?: boolean; amount?: number };
} & PropsWithChildren;

export default function AnimatedWrapper({
  as = "div",
  className = "",
  animation = fadeInAnimation({}),
  viewport = { once: true, amount: 0.2 },
  children,
}: AnimatedWrapperProps) {
  const MotionComponent = motionTags[as];

  return (
    <MotionComponent
      initial="hidden"
      whileInView="visible"
      exit="exit"
      viewport={viewport}
      variants={animation}
      className={className}
    >
      {children}
    </MotionComponent>
  );
}
