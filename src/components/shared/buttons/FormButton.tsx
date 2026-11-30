import type { Dispatch, ReactNode, SetStateAction } from "react";

import IconLoader from "../icons/IconLoader";

export interface FormButtonProps {
  children: string | ReactNode;
  className?: string;
  type?: "submit" | "button";
  variant?: "red" | "black";
  disabled?: boolean;
  isLoading?: boolean;
  onClick?: () => void | Dispatch<SetStateAction<boolean>>;
}

export default function FormButton({
  children,
  className = "",
  variant = "red",
  disabled = false,
  isLoading = false,
  onClick,
}: FormButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`relative flex items-center justify-center rounded-[6px] px-4 py-[13px] text-12semi text-white transition duration-300 ease-in-out enabled:focus-visible:brightness-[115%] disabled:opacity-50 enabled:xl:hover:brightness-[115%] ${
        variant === "red" ? "bg-main" : "bg-black"
      } ${className}`}
    >
      {children}
      {isLoading ? <IconLoader /> : ""}
    </button>
  );
}
