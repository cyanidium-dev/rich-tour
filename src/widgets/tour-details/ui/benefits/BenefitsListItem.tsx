import Image from "next/image";

import type { TourBenefitListItem } from "@/entities/tour/index";
import AnimatedListItem from "@/components/shared/animation/AnimatedListItem";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

interface BenefitsListItemProps {
  listItem: TourBenefitListItem;
}

export default function BenefitsListItem({ listItem }: BenefitsListItemProps) {
  const { text, sublist } = listItem;

  return (
    <AnimatedListItem>
      <div className="flex gap-x-5">
        <AnimatedWrapper
          animation={fadeInAnimation({ scale: 0.9, delay: 0.8 })}
          className="mt-[4px] size-[18px] rounded-full bg-main"
        ></AnimatedWrapper>
        <p className="xl:max-w-[calc(100%-24px-20px] max-w-[calc(100%-18px-20px)] text-20med">
          {text}
        </p>
      </div>
      {!sublist || !sublist.length ? null : (
        <ul className="mt-5 flex flex-col gap-y-2 pl-[37px] xl:pl-[44px]">
          {sublist.map((sublistItem, idx) => (
            <li key={idx} className="flex items-center gap-x-3">
              <Image src="/images/tour/benefits/arrow.svg" alt="arrow" width="22" height="12" />

              <p>{sublistItem}</p>
            </li>
          ))}
        </ul>
      )}
    </AnimatedListItem>
  );
}
