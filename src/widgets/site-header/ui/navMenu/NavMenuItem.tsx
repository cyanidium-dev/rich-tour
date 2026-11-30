"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import type { Dispatch, SetStateAction } from "react";

import { listItemVariants } from "@/components/shared/animation/animationVariants";

interface NavMenuItemProps {
  menuItem: { title: string; link: string };
  setIsHeaderMenuOpened?: Dispatch<SetStateAction<boolean>>;
  isAnimated?: boolean;
}

export default function NavMenuItem({
  menuItem,
  setIsHeaderMenuOpened,
  isAnimated = false,
}: NavMenuItemProps) {
  const { title, link } = menuItem;

  return (
    <motion.li
      variants={isAnimated ? listItemVariants : {}}
      viewport={{ once: true, amount: 0.2 }}
      onClick={() => {
        if (setIsHeaderMenuOpened) {
          setIsHeaderMenuOpened(false);
        }
      }}
    >
      <Link
        href={link}
        className="block border-b border-black pt-[26px] pb-[18px] text-16reg transition duration-300 ease-in-out focus-visible:text-main lg:border-none lg:py-0 lg:text-14reg xl:text-16reg xl:hover:text-main"
      >
        {title}
      </Link>
    </motion.li>
  );
}
