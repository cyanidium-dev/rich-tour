"use client";

import { motion } from "framer-motion";

export const motionTags = {
  div: motion.div,
  h1: motion.h1,
  h2: motion.h2,
  li: motion.li,
  p: motion.p,
  ul: motion.ul,
};

export type MotionTag = keyof typeof motionTags;
