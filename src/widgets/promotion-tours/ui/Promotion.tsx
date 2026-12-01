import { Container } from "@/shared/ui/index";
import { getPromotionTours } from "@/entities/tour/server";

import PromotionListDesk from "./PromotionListDesk";
import PromotionSwiperMob from "./PromotionSwiperMob";
import PromotionTitle from "./PromotionTitle";

const SECTION_ID = "promotion-tours-list";

export default async function Promotion() {
  const tours = await getPromotionTours();

  if (!tours || !tours.length) return null;

  return (
    <section id={SECTION_ID} className="mb-[148px] xl:mb-[204px]">
      <Container>
        <PromotionTitle />
        <PromotionListDesk tours={tours} />
      </Container>
      <PromotionSwiperMob tours={tours} />
    </section>
  );
}
