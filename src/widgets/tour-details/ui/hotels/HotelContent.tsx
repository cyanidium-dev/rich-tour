import { PortableText, type PortableTextTypeComponentProps } from "@portabletext/react";

import { RichTextImage } from "@/shared/ui";
import type { HotelVideoBlock, TourHotel } from "@/entities/tour";

import HotelVideo from "./HotelVideo";

export default function HotelContent({ value }: { value: TourHotel["fullDescription"] }) {
  return (
    <PortableText
      value={value}
      components={{
        types: {
          // PortableText calls these only for blocks of that _type; HotelVideo validates the rest.
          hotelVideoFile: ({ value }: PortableTextTypeComponentProps<HotelVideoBlock>) => (
            <HotelVideo value={value} />
          ),
          hotelYoutube: ({ value }: PortableTextTypeComponentProps<HotelVideoBlock>) => (
            <HotelVideo value={value} />
          ),
          // The hotel text column is at most 645px wide (half of the desktop grid or the hotel window).
          image: ({ value }: PortableTextTypeComponentProps<unknown>) => (
            <RichTextImage value={value} sizes="(max-width: 1023px) 100vw, 645px" />
          ),
        },
        block: {
          normal: ({ children }) => <p className="mb-4 text-base font-normal">{children}</p>,
        },
        list: {
          bullet: ({ children }) => (
            <ul className="mt-4 list-inside list-disc space-y-2 text-base font-normal">
              {children}
            </ul>
          ),
        },
        listItem: {
          bullet: ({ children }) => <li>{children}</li>,
          number: ({ children }) => <li>{children}</li>,
        },
      }}
    />
  );
}
