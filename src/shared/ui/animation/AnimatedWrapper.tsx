"use client";

import type { Variants } from "framer-motion";
import { motion } from "framer-motion";
import type { ElementType, PropsWithChildren } from "react";
import { useMemo } from "react";

import { fadeInAnimation } from "./animationVariants";

type AnimatedWrapperProps = {
  as?: ElementType;
  className?: string | undefined;
  animation?: Variants | undefined;
  viewport?: { once?: boolean; amount?: number };
} & PropsWithChildren;

export default function AnimatedWrapper({
  as: Component = "div",
  className = "",
  animation = fadeInAnimation({}),
  viewport = { once: true, amount: 0.2 },
  children,
}: AnimatedWrapperProps) {
  const MotionComponent = useMemo(() => motion.create(Component), [Component]);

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
