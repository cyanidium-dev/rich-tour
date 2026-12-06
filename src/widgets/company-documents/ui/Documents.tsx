import { readOptional } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation, MainButton } from "@/shared/ui";
import { getDocuments, getSiteSettings } from "@/entities/site-content/server";

import { toDocumentItems } from "../model/documentItems";
import { documentsDownloadUrl } from "../model/downloadUrl";
import DocumentsSwiper from "./DocumentsSwiper";
import DocumentsTitle from "./DocumentsTitle";

/** The button is optional: without settings the carousel is still shown, as before the button. */
async function loadAllDocumentsUrl(): Promise<string | undefined> {
  const settings = await readOptional("Documents file", () => getSiteSettings(), null);
  return documentsDownloadUrl(settings?.allDocuments?.asset?.url);
}

export default async function Documents() {
  const [documents, allDocumentsUrl] = await Promise.all([
    // Without documents the whole block is hidden.
    readOptional("Documents", () => getDocuments(), []),
    loadAllDocumentsUrl(),
  ]);
  const items = toDocumentItems(documents);
  if (!items.length) {
    return null;
  }

  return (
    <section className="section-spacing">
      <div className="mb-10 bg-black pt-[65px] pb-[55px] xl:mb-6 xl:pt-12 xl:pb-[73px]">
        <DocumentsTitle />
        <Container>
          <DocumentsSwiper items={items} />
        </Container>
      </div>
      {allDocumentsUrl && (
        <Container>
          <AnimatedWrapper animation={fadeInAnimation({ y: 30 })}>
            <a
              href={allDocumentsUrl}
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
      )}
    </section>
  );
}
