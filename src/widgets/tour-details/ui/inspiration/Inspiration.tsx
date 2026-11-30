import Link from "next/link";
import { Tour } from "@/entities/tour/index";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { MainButton } from "@/shared/ui/index";
import { Container } from "@/shared/ui/index";

import InspirationListMob from "./inspirationMob/InspirationListMob";
import InspirationListDesk from "./inspirationDesk/InspirationListDesk";
import AnimatedArrow from "./AnimatedArrow";

interface InspirationProps {
  tour: Tour;
}

export default function Inspiration({ tour }: InspirationProps) {
  const { programUpload, inspiration } = tour;

  return (
    <section className="mb-[148px] xl:mb-[180px]">
      <Container>
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-10 text-center text-36med xl:mb-12 xl:text-40med"
        >
          Натхнення
        </AnimatedWrapper>
      </Container>
      <InspirationListMob inspiration={inspiration} />
      <InspirationListDesk inspiration={inspiration} />
      <Container>
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30 })}
          className="relative mx-auto w-full max-w-[346px]"
        >
          <AnimatedArrow />
          <Link href={programUpload?.url || ""}>
            <MainButton variant="black" className="mx-auto h-16 w-full max-w-[346px]">
              Завантажити програму туру
            </MainButton>
          </Link>
        </AnimatedWrapper>
      </Container>
    </section>
  );
}
