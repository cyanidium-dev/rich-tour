import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";
import { Container } from "@/shared/ui/index";
import { getFaq } from "@/entities/site-content/server";

import FaqList from "./FaqList";

const SECTION_ID = "faq";

export default async function Faq() {
  const faqItems = await getFaq();

  return (
    <section id={SECTION_ID} className="mb-[148px] xl:mb-[180px]">
      <Container>
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-10 text-center text-36med xl:text-48med"
        >
          Часто задавані питання
        </AnimatedWrapper>
        <FaqList items={faqItems} />
      </Container>
    </section>
  );
}
