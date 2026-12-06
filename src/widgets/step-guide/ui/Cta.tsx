import { STEP_URL } from "@/shared/config";
import { pageText } from "@/shared/lib";
import { AnimatedWrapper, fadeInAnimation, MainButton } from "@/shared/ui";
import type { StepPageContent } from "@/entities/site-content";

import { ctaFallback } from "../model/content";

export default function Cta({ content }: { content?: StepPageContent["cta"] | undefined }) {
  return (
    <AnimatedWrapper
      animation={fadeInAnimation({ y: 30, delay: 0.4 })}
      className="flex-col justify-between overflow-hidden rounded-xl border-main md:flex md:w-[50%]"
    >
      <div className="items-center gap-x-5 px-7 py-7 sm:flex md:flex-col md:items-start md:px-6 lg:px-7">
        <p className="mx-auto mb-[22px] text-center text-24med sm:mx-0 sm:mb-0 sm:text-left md:mb-[22px]">
          {pageText(content?.title, ctaFallback.title)}
        </p>
        <a href={STEP_URL} target="_blank" rel="noopener noreferrer">
          <MainButton
            variant="ghost red"
            className="mx-auto h-12 w-[240px] text-14med sm:mx-0 xl:w-[210px]"
          >
            Переглянути тур
          </MainButton>
        </a>
      </div>
    </AnimatedWrapper>
  );
}
