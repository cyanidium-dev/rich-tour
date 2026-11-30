import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import BlockContent from "@/components/shared/BlockContent/BlockContent";

import type { ProgramListItemProps } from "../../model/program-types";

export default function ExcursionsListItem({ programItem }: ProgramListItemProps) {
  const { title, content } = programItem;

  return (
    <AnimatedWrapper as="li" animation={fadeInAnimation({ y: 30 })}>
      <div className="mb-4 flex gap-x-5">
        <AnimatedWrapper
          animation={fadeInAnimation({ scale: 0.9, delay: 0.8 })}
          className="mt-[4px] size-[18px] rounded-full bg-main"
        ></AnimatedWrapper>
        <p className="min-w-0 flex-1 text-20semi">{title}</p>
      </div>
      <BlockContent value={content} />
    </AnimatedWrapper>
  );
}
