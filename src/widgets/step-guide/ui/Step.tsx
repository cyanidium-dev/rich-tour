import { Container } from "@/shared/ui";
import type { StepPageContent } from "@/entities/site-content";
import StepHeader from "@/widgets/step-guide/ui/StepHeader";

import AnimatedArrowTop from "./AnimatedArrowTop";
import Cta from "./Cta";
import NewHorizons from "./NewHorizons";

const SECTION_ID = "step";

export default function Step({ content }: { content?: StepPageContent | null | undefined }) {
  return (
    <section
      id={SECTION_ID}
      className="section-spacing scroll-mt-[68px] lg:scroll-mt-[157px] xl:scroll-mt-[179px]"
    >
      <StepHeader />
      <Container className="relative flex flex-col gap-x-5 gap-y-10 md:flex-row">
        <AnimatedArrowTop />
        <Cta content={content?.cta} />
        <NewHorizons content={content?.newHorizons} />
      </Container>
    </section>
  );
}
