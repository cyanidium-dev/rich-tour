import { Container } from "@/shared/ui";
import type { TourShortInfo } from "@/entities/tour";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import ArrowHeadIcon from "@/components/shared/icons/ArrowHeadIcon";

import SearchForm from "../shared/search/SearchForm";
import type { SearchOption } from "../shared/search/SearchForm";
import SearchList from "./SearchList";

export default function Search({
  countries,
  tours,
  country,
  month,
}: {
  countries: SearchOption[];
  tours: TourShortInfo[];
  country?: string;
  month?: string;
}) {
  return (
    <section className="mb-[148px] pt-[34px] xl:mb-[180px] xl:pt-[44px]">
      <div className="w-screen items-center justify-center md:flex md:gap-x-[50px]">
        <AnimatedWrapper
          animation={fadeInAnimation({ x: -30, delay: 0.8 })}
          className="relative hidden h-[3px] w-[calc(50%-325px)] bg-main md:block"
        >
          <ArrowHeadIcon className="absolute top-[-10px] right-[-4px] rotate-180 text-main" />
        </AnimatedWrapper>
        <SearchForm
          variant="red"
          countries={countries}
          initialCountry={country}
          initialMonth={month}
        />
        <AnimatedWrapper
          animation={fadeInAnimation({ x: 30, delay: 0.8 })}
          className="relative hidden h-[3px] w-[calc(50%-325px)] bg-main md:block"
        >
          <ArrowHeadIcon className="absolute top-[-10px] left-[-4px] text-main" />
        </AnimatedWrapper>
      </div>
      <Container>
        <SearchList tours={tours} />
      </Container>
    </section>
  );
}
