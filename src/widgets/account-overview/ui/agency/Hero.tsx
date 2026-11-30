import { Container } from "@/shared/ui/index";
import AnimatedScribbleArrow from "@/widgets/account-overview/ui/AnimatedScribbleArrow";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

export default function AgencyHero() {
  return (
    <section className="relative">
      <Container className="relative pt-[40px] pb-[72px] xl:pt-[40px] xl:pb-[70px]">
        <div className="relative grid grid-cols-1 items-center gap-y-[32px] lg:grid-cols-[1fr_480px] lg:gap-x-10">
          <AnimatedWrapper
            as="h1"
            animation={fadeInAnimation({ x: -30 })}
            className="text-left text-32med uppercase xl:text-48med"
          >
            Кабінет агенції
          </AnimatedWrapper>
          <AnimatedScribbleArrow />

          <AnimatedWrapper
            as="p"
            animation={fadeInAnimation({ x: 30, delay: 0.4 })}
            className="justify-self-end text-left"
          >
            <span className="block text-16semi">Вітаємо в кабінеті агентства!</span>
            Керуйте заявками, переглядайте роботу агентів та відстежуйте статуси бронювань.
          </AnimatedWrapper>
        </div>
      </Container>
    </section>
  );
}
