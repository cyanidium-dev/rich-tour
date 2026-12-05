import { PortableText, type PortableTextTypeComponentProps } from "@portabletext/react";

import { RichTextImage } from "@/shared/ui";
import type { HotelVideoBlock, TourHotel } from "@/entities/tour";

import HotelVideo from "./HotelVideo";

export default function HotelContent({
  value,
  imageSizes,
}: {
  value: TourHotel["fullDescription"];
  /** `sizes` of an image in the text: the width of the column that shows this description. */
  imageSizes: string;
}) {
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
          image: ({ value }: PortableTextTypeComponentProps<unknown>) => (
            <RichTextImage value={value} sizes={imageSizes} />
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
