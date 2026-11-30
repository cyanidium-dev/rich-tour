import { Container } from "@/shared/ui/index";
import { Tour } from "@/entities/tour/index";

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
        {/*  @ts-expect-error*/}
        <ExcursionsList programList={excursions?.list} />
      </Container>
    </section>
  );
}
