import { readOptional } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import { getFaq } from "@/entities/site-content/server";

import FaqList from "./FaqList";

const SECTION_ID = "faq";

export default async function Faq() {
  const faqItems = await readOptional("FAQ", () => getFaq(), null);
  // Without the questions the whole block is hidden.
  if (!faqItems) return null;

  return (
    <section id={SECTION_ID} className="section-spacing">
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
