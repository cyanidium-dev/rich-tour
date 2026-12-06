import { pageText } from "@/shared/lib";
import { AnimatedWrapper, ArrowHeadIcon, fadeInAnimation } from "@/shared/ui";

import { offersFallback } from "../model/content";

export default function OffersTitle({ title }: { title?: string | null | undefined }) {
  return (
    <div className="mb-16 flex w-screen items-center justify-center gap-x-7 xl:mb-[43px] xl:gap-x-12">
      <AnimatedWrapper
        animation={fadeInAnimation({ x: -30, delay: 0.4 })}
        className="relative h-[3px] w-[calc(50%-142px)] bg-black xl:w-[calc(50%-267px)]"
      >
        <ArrowHeadIcon className="absolute top-[-10px] right-[-4px] rotate-180" />
      </AnimatedWrapper>
      <AnimatedWrapper
        as="h2"
        animation={fadeInAnimation({ y: 30 })}
        className="max-w-[228px] text-center text-32med xl:max-w-[438px] xl:text-40med"
      >
        {pageText(title, offersFallback.title)}
      </AnimatedWrapper>
      <AnimatedWrapper
        animation={fadeInAnimation({ x: 30, delay: 0.4 })}
        className="relative h-[3px] w-[calc(50%-142px)] bg-black xl:w-[calc(50%-267px)]"
      >
        <ArrowHeadIcon className="absolute top-[-10px] left-[-4px]" />
      </AnimatedWrapper>
    </div>
  );
}
