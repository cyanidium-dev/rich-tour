import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import LoginFormWithNotifications from "./LoginFormWithNotifications";

export default function SignIn() {
  return (
    <section className="mt-[18px] mb-[148px] xl:mb-[180px]">
      <Container>
        <div className="mx-auto max-w-[740px] rounded-[16px] border-black pt-[120px] pb-[178px] sm:border sm:px-8 xl:py-[74px]">
          <AnimatedWrapper
            as="h1"
            animation={fadeInAnimation({ y: 30 })}
            className="mb-6 text-center text-24semi"
          >
            Вхід для агентів
          </AnimatedWrapper>
          <LoginFormWithNotifications />
        </div>
      </Container>
    </section>
  );
}
