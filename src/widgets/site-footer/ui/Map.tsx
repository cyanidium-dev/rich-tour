import Image from "next/image";

import type { SiteContacts } from "@/entities/site-content";

import mapLvivCitiesImage from "../assets/footer/map-lviv-cities.webp";

export default function Map({ contacts }: { contacts: SiteContacts | null }) {
  if (!contacts?.map) {
    return null;
  }

  return (
    <a href={contacts.map} target="_blank" rel="noopener noreferrer nofollow">
      <div className="relative mx-auto mt-8 aspect-[246/246] max-w-[246px] overflow-hidden rounded-[12px] md:mx-0 md:mt-0 md:max-w-full xl:aspect-[264/245] xl:max-w-[264px]">
        <Image
          src={mapLvivCitiesImage}
          alt="Карта околиць Львова"
          fill
          sizes="90vw"
          className="object-cover"
        />
      </div>
    </a>
  );
}
