import Image from "next/image";

import { Container } from "@/shared/ui/index";
import type { AgencyProfile } from "@/entities/user";
import AgencyInfoSection from "@/widgets/account-menu/ui/agency/AgencyInfoSection";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

export default function AgencySettingsContent({ user }: { user: AgencyProfile }) {
  return (
    <Container className="flex flex-col gap-6 xl:flex-row-reverse xl:justify-between">
      <div className="xl:w-[40.6%]">
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-5 text-center text-32med md:text-left xl:mb-7 xl:text-48med"
        >
          Дані агенції
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ y: 30, delay: 0.4 })}
          className="xl:text-18light mb-6 text-center text-14light md:text-left xl:mb-[44px]"
        >
          Оновлюйте контактні дані, логін та реквізити агенції для роботи з кабінетом.
        </AnimatedWrapper>
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30, delay: 0.8 })}
          className="relative h-[221px] w-full overflow-hidden rounded-[12px] md:h-[342px]"
        >
          <Image
            src="/images/dashboard/menu/settingsImage.webp"
            alt="background"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="absolute top-0 left-0 object-cover"
          />
        </AnimatedWrapper>
      </div>
      <AgencyInfoSection user={user} />
    </Container>
  );
}
