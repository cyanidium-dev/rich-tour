import type { Dispatch, ReactNode, SetStateAction } from "react";

import { cn } from "@/shared/lib";

type SecondaryButtonProps = {
  children: string | ReactNode;
  className?: string;
  onClick?: () => void | Dispatch<SetStateAction<boolean>>;
};

export default function SecondaryButton({
  children,
  className = "",
  onClick,
}: SecondaryButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-center justify-center rounded-full border-[1.5px] border-black bg-white px-3 py-[5.5px] text-14med transition duration-300 ease-in-out focus-visible:bg-black focus-visible:text-white xl:hover:bg-black xl:hover:text-white",
        className,
      )}
    >
      {children}
    </button>
  );
}
