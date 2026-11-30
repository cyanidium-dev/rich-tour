import type { Dispatch, ReactNode, SetStateAction } from "react";

import IconButton from "../buttons/IconButton";
import CrossInCircleIcon from "../icons/CrossInCircleIcon";

interface ModalProps {
  isPopUpShown: boolean;
  setIsPopUpShown: Dispatch<SetStateAction<boolean>>;
  children: ReactNode;
  className?: string;
}

export default function BookingFormModal({
  isPopUpShown,
  setIsPopUpShown,
  children,
  className = "",
}: ModalProps) {
  return (
    <div
      className={`${
        isPopUpShown
          ? "-translate-y-[calc(50dvh-50%)] scale-100 opacity-100"
          : "pointer-events-none scale-90 opacity-0"
      } fixed bottom-0 left-1/2 z-[60] max-h-[calc(100dvh-80px)] w-[87.8%] max-w-[740px] -translate-x-1/2 transform rounded-[16px] bg-white transition duration-[600ms] ease-out xl:max-h-[calc(100dvh-80px)] ${className}`}
    >
      <div className="relative w-full rounded-[16px] bg-main px-6 py-[21px] xl:py-[27px]">
        <h3 className="text-16semi text-white md:text-center xl:text-24semi">
          Форма бронювання туру
        </h3>
        <IconButton
          handleClick={() => setIsPopUpShown(false)}
          className="absolute top-[15px] right-[9px] size-8 xl:top-[19px] xl:right-[21px] xl:size-[46px]"
        >
          {<CrossInCircleIcon className="size-full" />}
        </IconButton>
      </div>
      <div className="popup-scroll scrollbar max-h-[calc(100dvh-80px-62px)] scrollbar-thumb-main scrollbar-track-transparent overflow-y-auto px-6 pt-[33px] pb-5 scrollbar-thumb-rounded-full scrollbar-track-rounded-full scrollbar-w-[3px] lg:px-9 lg:pt-7 lg:pb-8 xl:max-h-[calc(100dvh-80px-84px)]">
        {children}
      </div>
    </div>
  );
}
