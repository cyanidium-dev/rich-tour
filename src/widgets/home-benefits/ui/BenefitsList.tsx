import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { listVariants } from "@/components/shared/animation/animationVariants";

import BenefitItem from "./BenefitItem";

export default function BenefitsList() {
  const benefitsList = [
    { value: "14+", description: "Років в туризмі" },
    { value: "170+", description: "Нових міст" },
    { value: "700+", description: "Виконаних турів" },
  ];

  return (
    <AnimatedWrapper
      as="ul"
      animation={listVariants({ staggerChildren: 0.5, delayChildren: 0.4 })}
      className="mb-10 flex flex-col gap-5 sm:flex-row md:mb-5 md:gap-4 xl:gap-5"
    >
      {benefitsList.map((benefit, idx) => (
        <BenefitItem key={idx} benefit={benefit} />
      ))}
    </AnimatedWrapper>
  );
}
