import { cn } from "@/shared/lib";
import { Container } from "@/shared/ui";
import type { Tour } from "@/entities/tour";

import IncludedList from "./IncludedList";
import NotIncludedList from "./NotIncludedList";

type TourCostDetailsProps = {
  tour: Tour;
};

export default function TourCostDetails({ tour }: TourCostDetailsProps) {
  const { includedInCost, notIncludedInCost } = tour;
  const hasIncluded = includedInCost.length > 0;
  const hasNotIncluded = notIncludedInCost.length > 0;
  const hasStrongIncludedMajority =
    hasNotIncluded &&
    includedInCost.length >= notIncludedInCost.length * 2 &&
    includedInCost.length - notIncludedInCost.length >= 3;
  const fullWidth = hasStrongIncludedMajority || !hasIncluded || !hasNotIncluded;

  return (
    <section className="section-spacing">
      <Container
        className={cn(
          "flex flex-col",
          fullWidth ? "gap-y-8 lg:gap-y-10" : "gap-y-[70px] md:flex-row",
        )}
      >
        <IncludedList includedInCost={includedInCost} fullWidth={fullWidth} />
        {hasStrongIncludedMajority && <hr className="w-full border-t border-lightGrey" />}
        <NotIncludedList notIncludedInCost={notIncludedInCost} fullWidth={fullWidth} />
      </Container>
    </section>
  );
}
