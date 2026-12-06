import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";
import type { StepPageContent } from "@/entities/site-content";

import { newHorizonsFallback as fallback } from "../model/content";

export default function NewHorizons({
  content,
}: {
  content?: StepPageContent["newHorizons"] | undefined;
}) {
  return (
    <AnimatedWrapper
      animation={fadeInAnimation({ y: 30 })}
      className="relative overflow-hidden rounded-xl text-white md:w-[50%]"
    >
      <Image
        src={pageImage(content?.image, fallback.image)}
        alt="background"
        className="absolute top-0 left-0 -z-10 h-full w-full object-cover"
      />
      <div className="px-8 py-[44px] xl:px-10">
        <h3 className="mb-[201px] text-center text-32med sm:text-left xl:mb-[189px]">
          {pageText(content?.title, fallback.title)}
        </h3>
        <p className="mx-auto max-w-[266px] text-center text-14reg sm:mx-0 sm:text-left">
          {pageText(content?.text, fallback.text)}
        </p>
      </div>
    </AnimatedWrapper>
  );
}
