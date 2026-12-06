import { AnimatedWrapper, listVariants } from "@/shared/ui";

import type { BenefitStat } from "../model/stats";
import BenefitItem from "./BenefitItem";

export default function BenefitsList({ benefits }: { benefits: BenefitStat[] }) {
  return (
    <AnimatedWrapper
      as="ul"
      animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
      className="mb-10 flex flex-col gap-5 sm:flex-row md:mb-5 md:gap-4 xl:gap-5"
    >
      {benefits.map((benefit, idx) => (
        <BenefitItem key={idx} benefit={benefit} />
      ))}
    </AnimatedWrapper>
  );
}
