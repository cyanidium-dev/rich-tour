import { Container } from "@/shared/ui/index";
import type { Tour } from "@/entities/tour/index";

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
