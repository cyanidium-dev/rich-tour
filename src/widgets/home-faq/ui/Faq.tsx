import { connection } from "next/server";

import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import { Container } from "@/shared/ui/index";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import { allFaqQuery } from "@/lib/sanity/queries";

import FaqList from "./FaqList";

const SECTION_ID = "faq";

export default async function Faq() {
  await connection();
  const faqItems = await client.fetch(
    allFaqQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.faq]),
  );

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
