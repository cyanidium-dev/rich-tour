import Image from "next/image";

import imageAsset28 from "../assets/home/step/step.webp";

const StepHeader = () => {
  return (
    <div className="mt-[13px] mb-[28px] flex items-center gap-x-[14px] bg-red px-7 py-6 lg:mt-[36px] lg:mb-[32px]">
      <Image
        src={imageAsset28}
        alt="background"
        width={174}
        height={174}
        className="size-[69px] xl:size-[87px]"
      />
      <div className="flex flex-col justify-between text-white">
        <p className="mb-[10px] text-12med xl:mb-1 xl:text-14med">STORY TRAVEL EMOTIONS PHOTO</p>
        <h2 className="text-24bold xl:text-32bold">S.T.E.P</h2>
      </div>
    </div>
  );
};

export default StepHeader;
