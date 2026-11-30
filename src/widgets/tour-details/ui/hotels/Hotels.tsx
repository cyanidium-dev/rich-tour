"use client";

import Image from "next/image";
import { useCallback, useState } from "react";

import { Container } from "@/shared/ui/index";
import HotelsTitle from "@/widgets/tour-details/ui/hotels/HotelsTitle";
import { MainButton } from "@/shared/ui/index";

import HotelContent from "@/widgets/tour-details/ui/hotels/HotelContent";
import HotelModal from "./HotelModal";
import HotelModalContent from "@/widgets/tour-details/ui/hotels/HotelModalContent";
import AnimatedSwitch from "@/widgets/tour-details/ui/hotels/AnimatedSwitch";
import { AnimatePresence } from "framer-motion";

import { useCurrency } from "@/context/CurrencyContext";
import { TourHotel } from "@/entities/tour/index";

export default function Hotels({
  title,
  stars,
  price,
  fullDescription,
  shortDescription,
  gallery,
  galleryVariants,
}: TourHotel) {
  const { convert, selected: currency } = useCurrency();
  const [isPopUpShown, setIsPopUpShown] = useState(false);
  const togglePopUp = useCallback(() => setIsPopUpShown((prevState) => !prevState), []);
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section className="mb-[125px] xl:mb-[180px]">
      <Container>
        <HotelsTitle />
        <HotelModal isPopUpShown={isPopUpShown} setIsPopUpShown={setIsPopUpShown} title={title}>
          <HotelModalContent
            title={title}
            stars={stars}
            description={fullDescription}
            gallery={galleryVariants?.map((item) => item.modal) ?? gallery}
          />
        </HotelModal>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between">
            <div>
              <h2 className="mb-4 text-2xl font-bold">
                {title}
                {stars != null && <> {stars}★</>}
              </h2>

              <HotelContent value={shortDescription} />
              <MainButton onClick={togglePopUp} className="h-12 text-14med xl:w-[325px]">
                Дізнатися більше
              </MainButton>
            </div>
          </div>

          <div className="relative aspect-[645/307] overflow-hidden rounded-3xl">
            {/*<Image fill alt={title} className="w-full object-cover" src={gallery[0]} />*/}
            <AnimatePresence mode="wait">
              <AnimatedSwitch key={gallery[activeIndex]} className="absolute inset-0">
                <Image
                  fill
                  alt={title}
                  src={galleryVariants?.[activeIndex]?.feature ?? gallery[activeIndex]}
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 645px"
                  priority
                />
              </AnimatedSwitch>
            </AnimatePresence>
            <div className="absolute top-[-232px] right-[-150px] z-10 aspect-[1.15/1] w-[257px] rounded-full bg-main text-white lg:top-[-100px] lg:right-[-30px]">
              <p className="absolute bottom-[50px] text-[22px] font-medium lg:right-[40px]">
                {" "}
                від {convert(price)} {currency === "EUR" ? "€" : "$"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid max-h-32 grid-cols-2 gap-4 overflow-hidden md:grid-cols-4">
          {/*{gallery.slice(1, 5).map((url, i) => <Image key={i} width={265} height={161} alt={title}  className="rounded-2xl object-cover w-full h-32" src={url} />)}*/}
          {gallery.slice(0, 4).map((url, i) => {
            const isActive = i === activeIndex;

            return (
              <button
                key={url}
                type="button"
                onClick={() => setActiveIndex(i)}
                className={`relative h-32 w-full overflow-hidden rounded-2xl transition ${isActive ? "scale-[0.97] ring-2 ring-main" : "hover:scale-[0.98]"} `}
              >
                <Image
                  src={galleryVariants?.[i]?.thumb ?? url}
                  alt={title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, 265px"
                />
              </button>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
