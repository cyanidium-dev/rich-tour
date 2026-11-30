import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import BlockContent from "@/components/shared/BlockContent/BlockContent";

import type { ProgramListItemProps } from "../../model/program-types";

export default function ProgramListItem({ programItem }: ProgramListItemProps) {
  const { title, content } = programItem;

  return (
    <AnimatedWrapper as="li" animation={fadeInAnimation({ y: 30 })}>
      <div className="mb-7 h-[61px] rounded-full bg-main px-4 py-2 md:px-[10px]">
        <p className="flex h-full w-full items-center justify-center rounded-full bg-white px-9 text-20semi md:w-fit">
          {title}
        </p>
      </div>
      <BlockContent value={content} programListStyle />
    </AnimatedWrapper>
  );
}
