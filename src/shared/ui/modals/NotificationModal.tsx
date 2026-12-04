import type { Dispatch, ReactNode, SetStateAction } from "react";

import { cn } from "@/shared/lib";

import IconButton from "../buttons/IconButton";
import IconCross from "../icons/IconCross";

type ModalProps = {
  isPopUpShown: boolean;
  setIsPopUpShown: Dispatch<SetStateAction<boolean>>;
  children: ReactNode;
  className?: string;
};

export default function NotificationModal({
  isPopUpShown,
  setIsPopUpShown,
  children,
  className = "",
}: ModalProps) {
  return (
    <div
      className={cn(
        isPopUpShown
          ? "-translate-y-[calc(50dvh-50%)] scale-100 opacity-100"
          : "pointer-events-none scale-90 opacity-0",
        "fixed bottom-0 left-1/2 z-[60] popup-scroll scrollbar max-h-[calc(100dvh-90px)] w-[303px] -translate-x-1/2 transform scrollbar-thumb-transparent scrollbar-track-main overflow-y-auto rounded-2xl bg-white transition duration-[600ms] ease-out scrollbar-thumb-rounded-full scrollbar-track-rounded-full scrollbar-w-[3px] md:w-[740px] xl:max-h-[calc(100dvh-188px)]",
        className,
      )}
    >
      <div className="absolute top-[18px] right-[18px] z-[70] xl:top-[22px] xl:right-[22px]">
        <IconButton handleClick={() => setIsPopUpShown(false)} className="size-6 xl:size-8">
          {<IconCross className="size-full" />}
        </IconButton>
      </div>
      {children}
    </div>
  );
}
