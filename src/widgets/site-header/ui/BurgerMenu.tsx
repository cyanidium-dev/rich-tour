import { AnimatePresence, motion } from "framer-motion";
import type { Dispatch, SetStateAction } from "react";

import { cn } from "@/shared/lib";
import { Container } from "@/shared/ui";
import AnimatedArrow from "@/widgets/site-header/ui/AnimatedArrow";
import NavMenu from "@/widgets/site-header/ui/navMenu/NavMenu";

const burgerMenuVariants = {
  hidden: { x: 0, opacity: 0 },
  visible: {
    x: 0,
    opacity: 1,
    transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] as const },
  },
  exit: {
    x: 0,
    opacity: 0,
    transition: { duration: 0.3, ease: [0.42, 0, 1, 1] as const },
  },
};

type BurgerMenuProps = {
  isHeaderMenuOpened: boolean;
  setIsHeaderMenuOpened: Dispatch<SetStateAction<boolean>>;
  showSmartTours: boolean;
};

export default function BurgerMenu({
  isHeaderMenuOpened,
  setIsHeaderMenuOpened,
  showSmartTours,
}: BurgerMenuProps) {
  return (
    <AnimatePresence>
      {isHeaderMenuOpened && (
        <motion.div
          viewport={{ once: true, amount: 0.2 }}
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={burgerMenuVariants}
          className={cn(
            isHeaderMenuOpened && "no-doc-scroll",
            "absolute top-[68px] right-0 z-50 h-[calc(100dvh-68px)] w-[100vw] overflow-y-auto bg-white py-4 sm:py-10 lg:hidden",
          )}
        >
          <Container>
            <NavMenu
              setIsHeaderMenuOpened={setIsHeaderMenuOpened}
              isAnimated
              showSmartTours={showSmartTours}
            />
            <AnimatedArrow />
          </Container>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
