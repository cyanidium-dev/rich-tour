"use client";

import { motion } from "framer-motion";

interface BurgerMenuButtonProps {
  isHeaderMenuOpened?: boolean;
  toggleHeaderMenuOpen?: () => void;
}

export default function BurgerMenuButton({
  isHeaderMenuOpened = false,
  toggleHeaderMenuOpen,
}: BurgerMenuButtonProps) {
  return (
    <button
      aria-label="open menu button"
      type="button"
      onClick={toggleHeaderMenuOpen}
      className="group relative z-[60] h-9 w-9 px-[6.6px] py-[10px] outline-none xl:hidden"
    >
      <div className="relative h-full w-full">
        {/* Верхня лінія */}
        <motion.span
          className="absolute h-[1.8px] w-full rounded-md"
          initial={{
            top: "2px",
            left: "0",
            opacity: 1,
            backgroundColor: "var(--black)",
          }}
          animate={
            isHeaderMenuOpened
              ? {
                  top: "9px", // Переміщаємо в центр
                  left: "0",
                  opacity: 0,
                  backgroundColor: "var(--black)",
                }
              : {
                  top: "2px", // Повертаємо на початкове місце
                  left: "0",
                  opacity: 1,
                  backgroundColor: "var(--black)",
                }
          }
          transition={{ duration: 0.7, ease: "easeOut" }} // Плавний перехід
        />

        {/* Середня лінія */}
        <motion.span
          className="absolute h-[1.8px] w-full rounded-md"
          initial={{
            top: "9px",
            left: "0",
            backgroundColor: "var(--black)",
          }}
          animate={
            isHeaderMenuOpened
              ? { rotate: "45deg", backgroundColor: "var(--black)" } // Обертання при відкритому меню
              : { rotate: "0deg", backgroundColor: "var(--black)" } // Повертаємо назад
          }
          transition={{ duration: 0.7, ease: "easeOut" }}
        />

        {/* Нижня лінія */}
        <motion.span
          className="absolute h-[1.8px] w-full rounded-md"
          initial={{
            top: "16px",
            left: "0",
            backgroundColor: "var(--black)",
          }}
          animate={
            isHeaderMenuOpened
              ? {
                  rotate: "-45deg",
                  top: "9px",
                  backgroundColor: "var(--black)",
                } // Обертання і переміщення при відкритому меню
              : {
                  rotate: "0deg",
                  top: "16px",
                  backgroundColor: "var(--black)",
                } // Повертаємо назад
          }
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </div>
    </button>
  );
}
