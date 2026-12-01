import { Container } from "@/shared/ui";
import type { Tour } from "@/entities/tour";

import ExcursionsList from "./ExcursionsList";
import ExcursionsTitle from "./ExcursionsTitle";

interface ProgramProps {
  tour: Tour;
}

export default function Excursions({ tour }: ProgramProps) {
  const { excursions } = tour;

  return (
    <section className="mb-[125px] xl:mb-[180px]">
      <Container>
        <ExcursionsTitle />
        <ExcursionsList programList={excursions?.list} />
      </Container>
    </section>
  );
}
