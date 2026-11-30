import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import SignUpFormWithNotifications from "./SignUpFormWithNotifications";

export default function SignUp() {
  return (
    <section className="mt-[18px] mb-[148px] xl:mb-[180px]">
      <Container>
        <div className="mx-auto max-w-[740px] rounded-[16px] border-black pt-[116px] sm:px-8 md:border md:py-20">
          <AnimatedWrapper
            as="h1"
            animation={fadeInAnimation({ y: 30 })}
            className="mb-6 text-center text-24semi"
          >
            Реєстрація агента
          </AnimatedWrapper>
          <SignUpFormWithNotifications />
        </div>
      </Container>
    </section>
  );
}
