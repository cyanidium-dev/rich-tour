import { connection } from "next/server";

import { allDocumentsUrl } from "./mockedData";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { Container } from "@/shared/ui";
import DocumentsTitle from "./DocumentsTitle";
import { MainButton } from "@/shared/ui";
import DocumentsSwiper from "./DocumentsSwiper";

import { sanityClient as client, sanityFetchOptions, SANITY_CACHE_TAGS } from "@/shared/api/server";
import type { RawDocument } from "./types";
import { allDocQuery } from "@/lib/sanity/queries";

export default async function Documents() {
  await connection();
  const documents = await client.fetch<RawDocument[] | null>(
    allDocQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.documents]),
  );
  if (!documents || !documents.length) {
    return null;
  }
  const items = documents.map(({ name, doc }) => ({
    image: {
      url: doc.asset.url,
      alt: name,
    },
  }));

  return (
    <section className="mb-[148px] xl:mb-[180px]">
      <div className="mb-10 bg-black pt-[65px] pb-[55px] xl:mb-6 xl:pt-12 xl:pb-[73px]">
        <DocumentsTitle />
        <Container>
          <DocumentsSwiper items={items} />
        </Container>
      </div>
      <Container>
        <AnimatedWrapper animation={fadeInAnimation({ y: 30 })}>
          <a
            href={allDocumentsUrl || ""}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mx-auto block w-full max-w-[346px]"
          >
            <MainButton variant="black" className="h-[62px] w-full text-16med">
              Завантажити документи
            </MainButton>
          </a>
        </AnimatedWrapper>
      </Container>
    </section>
  );
}
