import type { Dispatch, ReactNode, SetStateAction } from "react";

import { cn } from "@/shared/lib";

type MainButtonProps = {
  children: string | ReactNode;
  className?: string;
  type?: "submit" | "button";
  variant?: "ghost white" | "ghost red" | "ghost black" | "red" | "white" | "black";
  onClick?: () => void | Dispatch<SetStateAction<boolean>>;
};

export default function MainButton({
  children,
  type = "button",
  className = "",
  variant = "red",
  onClick,
}: MainButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={cn(
        'relative flex cursor-pointer items-center justify-center overflow-hidden rounded-full border-[1.5px] px-[14.5px] py-[10px] transition duration-300 ease-in-out before:absolute before:top-0 before:left-0 before:z-10 before:h-full before:w-0 before:rounded-full before:duration-700 before:ease-in-out before:will-change-transform before:content-[""] focus-visible:before:w-full active:scale-95 xl:py-[14px] xl:hover:before:w-full',
        variant === "red"
          ? "border-main bg-main text-white before:bg-white focus-visible:text-main xl:hover:text-main"
          : variant === "ghost red"
            ? "border-main bg-white text-main before:bg-main focus-visible:text-white xl:hover:text-white"
            : variant === "ghost white"
              ? "border-white bg-transparent text-white before:bg-white focus-visible:text-black xl:hover:text-black"
              : variant === "ghost black"
                ? "border-black text-black before:bg-black focus-visible:text-white xl:hover:text-white"
                : variant === "white"
                  ? "border-white bg-white text-main before:bg-main focus-visible:text-white xl:hover:text-white"
                  : "border-black bg-black text-white before:bg-white focus-visible:text-black xl:hover:text-black",
        className,
      )}
    >
      <span className="relative z-20"> {children}</span>
    </button>
  );
}
