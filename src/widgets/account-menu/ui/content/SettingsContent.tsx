import Image from "next/image";

import { Container } from "@/shared/ui/index";
import type { AgentProfile } from "@/entities/user";
// import AgentInfoFormWithNotifications from "./AgentInfoFormWithNotifications";
import AgentInfoSection from "@/widgets/account-menu/ui/content/AgentInfoSection";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

export default function SettingsContent({ user }: { user: AgentProfile }) {
  return (
    <Container className="flex flex-col gap-6 xl:flex-row-reverse xl:justify-between">
      <div className="xl:w-[40.6%]">
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-5 text-center text-32med md:text-left xl:mb-7 xl:text-48med"
        >
          Заповніть інформацію!
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ y: 30, delay: 0.4 })}
          className="xl:text-18light mb-6 text-center text-14light md:text-left xl:mb-[44px]"
        >
          Заповніть всю інформацію, щоб мати можливість зробити бронювання.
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
      <AgentInfoSection user={user} />
    </Container>
  );
}
