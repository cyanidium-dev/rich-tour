import { Container } from "@/shared/ui";
import type { Tour } from "@/entities/tour";

import ProgramList from "./ProgramList";
import ProgramTitle from "./ProgramTitle";

interface ProgramProps {
  tour: Tour;
}

export default function Program({ tour }: ProgramProps) {
  const { program } = tour;

  return (
    <section className="mb-[125px] xl:mb-[180px]">
      <Container>
        <ProgramTitle />
        <ProgramList programList={program?.list} />
      </Container>
    </section>
  );
}
