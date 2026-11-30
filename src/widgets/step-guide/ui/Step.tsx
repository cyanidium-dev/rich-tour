import { Container } from "@/shared/ui/index";
import StepHeader from "@/widgets/step-guide/ui/StepHeader";

import AnimatedArrowTop from "./AnimatedArrowTop";
import Cta from "./Cta";
import NewHorizons from "./NewHorizons";

const SECTION_ID = "step";

export default function Step() {
  return (
    <section
      id={SECTION_ID}
      className="mb-[148px] scroll-mt-[68px] lg:scroll-mt-[157px] xl:mb-[180px] xl:scroll-mt-[179px]"
    >
      <StepHeader />
      <Container className="relative flex flex-col gap-x-5 gap-y-10 md:flex-row">
        <AnimatedArrowTop />
        <Cta />
        <NewHorizons />
      </Container>
    </section>
  );
}
