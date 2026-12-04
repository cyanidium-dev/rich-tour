import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";

import SignUpFormWithNotifications from "./SignUpFormWithNotifications";

export default function SignUp() {
  return (
    <section className="mt-[18px] section-spacing">
      <Container>
        <div className="mx-auto max-w-[740px] rounded-2xl border-black pt-[116px] sm:px-8 md:border md:py-20">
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
