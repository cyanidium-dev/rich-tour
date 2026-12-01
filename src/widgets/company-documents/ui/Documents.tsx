import { AnimatedWrapper, Container, fadeInAnimation, MainButton } from "@/shared/ui";
import { getDocuments } from "@/entities/site-content/server";

import { allDocumentsUrl } from "../model/content";
import DocumentsSwiper from "./DocumentsSwiper";
import DocumentsTitle from "./DocumentsTitle";

export default async function Documents() {
  const documents = await getDocuments();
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
