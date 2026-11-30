import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import { Container } from "@/shared/ui/index";
import type { TourShortInfo } from "@/entities/tour/index";
import { allBasicToursWithPromotionQuery } from "@/entities/tour/server";

import PromotionListDesk from "./PromotionListDesk";
import PromotionSwiperMob from "./PromotionSwiperMob";
import PromotionTitle from "./PromotionTitle";

const SECTION_ID = "promotion-tours-list";

export default async function Promotion() {
  const tours = await client.fetch<TourShortInfo[]>(
    allBasicToursWithPromotionQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.tours]),
  );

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
