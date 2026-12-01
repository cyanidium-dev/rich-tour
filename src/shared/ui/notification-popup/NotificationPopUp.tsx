import Image from "next/image";
import type { Dispatch, SetStateAction } from "react";

import imageAsset45 from "../assets/notifications/arrow.svg";
import imageAsset46 from "../assets/notifications/sea.webp";
import NotificationModal from "../modals/NotificationModal";

interface NotificationPopUpProps {
  title: string;
  description: string;
  isPopUpShown: boolean;
  setIsPopUpShown: Dispatch<SetStateAction<boolean>>;
}

export default function NotificationPopUp({
  title,
  description,
  isPopUpShown,
  setIsPopUpShown,
}: NotificationPopUpProps) {
  return (
    <NotificationModal isPopUpShown={isPopUpShown} setIsPopUpShown={setIsPopUpShown}>
      <div className="mx-auto mb-[60px] px-[38px] pt-[78px] xl:mb-[55px] xl:pt-[55px]">
        <h3 className="mx-auto mb-6 max-w-[386px] text-center text-24semi xl:text-40semi">
          {title}
        </h3>
        <p className="mx-auto max-w-[560px] text-center text-16reg [overflow-wrap:anywhere] break-words whitespace-pre-wrap select-text xl:text-20reg">
          {description}
        </p>
      </div>
      <Image
        src={imageAsset45}
        alt="arrow"
        width="162"
        height="143"
        className="absolute top-[18px] left-[17px] h-auto w-[92px] scale-x-[-1] md:top-[62px] md:right-[38px] md:left-auto md:w-[141px] md:scale-x-[1]"
      />
      <div className="relative h-[182px] w-full overflow-hidden rounded-[16px]">
        <Image
          src={imageAsset46}
          alt="sea"
          sizes="90vw"
          fill
          className="h-full w-full object-cover object-left"
        />
      </div>
    </NotificationModal>
  );
}
