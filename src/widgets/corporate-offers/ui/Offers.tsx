import { Container } from "@/shared/ui";
import type { CorporatePageContent } from "@/entities/site-content";

import OffersListDesk from "./OffersListDesk";
import OffersListMob from "./OffersListMob";
import OffersTitle from "./OffersTitle";

export default function Offers({
  content,
}: {
  content?: CorporatePageContent["offers"] | undefined;
}) {
  return (
    <section className="section-spacing">
      <OffersTitle title={content?.title} />
      <Container>
        <OffersListMob offers={content} />
        <OffersListDesk offers={content} />
      </Container>
    </section>
  );
}
