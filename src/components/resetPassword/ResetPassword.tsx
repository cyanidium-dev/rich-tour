import { Container } from "@/shared/ui";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import ResetPasswordFormWithNotifications from "./ResetPasswordFormWithNotifications";

export default function ResetPassword() {
  return (
    <section className="mt-[18px] mb-[148px] xl:mb-[180px]">
      <Container>
        <div className="mx-auto max-w-[740px] rounded-[16px] border-black pt-[120px] pb-[178px] sm:border sm:px-8 xl:py-[74px]">
          <AnimatedWrapper
            as="h1"
            animation={fadeInAnimation({ y: 30 })}
            className="mb-6 text-center text-24semi"
          >
            Відновлення паролю
          </AnimatedWrapper>
          <AnimatedWrapper
            as="p"
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            className="mx-auto mb-6 max-w-[197px] text-center text-14reg"
          >
            Вкажіть новий пароль для свого кабінету.
          </AnimatedWrapper>
          <ResetPasswordFormWithNotifications />
        </div>
      </Container>
    </section>
  );
}
