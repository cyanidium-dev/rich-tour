import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

type IconButtonProps = {
  handleClick: () => void;
  children: ReactNode;
  className?: string;
};

export default function IconButton({ handleClick, children, className = "" }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label="icon button"
      onClick={handleClick}
      className={cn(
        "will-change-transform outline-none before:absolute before:top-0 before:left-0 before:-z-10 before:size-full before:rounded-full before:bg-main before:opacity-0 before:blur-[4px] before:transition before:duration-300 before:ease-out before:content-[''] focus-visible:before:opacity-20 active:before:opacity-20 supports-[backdrop-filter]:before:blur-[4px] lg:hover:before:opacity-20",
        className,
      )}
    >
      {children}
    </button>
  );
}
