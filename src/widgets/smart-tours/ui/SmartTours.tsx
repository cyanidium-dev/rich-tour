import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";
import type { HomePageContent } from "@/entities/site-content";
import { getSmartTours } from "@/entities/tour/server";

import { smartToursFallback as fallback } from "../model/content";
import AnimatedArrow from "./AnimatedArrow";
import SmartToursSwiper from "./SmartToursSwiper";

const SECTION_ID = "smart-tours";

export default async function SmartTours({
  content,
}: {
  content?: HomePageContent["smartTours"] | undefined;
}) {
  const tours = await getSmartTours();
  if (!tours.length) return null;

  return (
    <section
      id={SECTION_ID}
      className="relative section-spacing scroll-mt-[68px] lg:scroll-mt-[77px] xl:scroll-mt-[99px]"
    >
      <div
        className={
          "mb-10 w-dvw px-4 xs:px-[25px] sm:mx-[calc((100vw-640px)/2)] sm:max-w-[640px] md:mr-0 md:mb-0 md:ml-[calc((100vw-768px)/2)] md:flex md:max-w-full md:pr-0 lg:ml-[calc((100vw-1024px)/2)] xl:ml-[calc((100vw-1280px)/2)] xl:pl-[80px]"
        }
      >
        <AnimatedWrapper
          animation={fadeInAnimation({ y: 30 })}
          className="relative h-[408px] w-full overflow-hidden rounded-xl py-9 text-white md:mr-5 md:h-[332px] md:w-[325px] xl:h-[408px] xl:w-[455px]"
        >
          <Image
            src={pageImage(content?.image, fallback.image)}
            alt="background"
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="absolute top-0 left-0 -z-20 object-cover object-left"
          />

          <div className="absolute top-[-164px] left-[calc(50%-163px)] -z-10 h-[341px] w-[326px] rounded-full bg-main xl:top-[-214px] xl:left-[calc(50%-227.5px)] xl:h-[455px] xl:w-[455px]"></div>
          <h2 className="mx-auto mb-[147px] max-w-[143px] text-center text-36med md:mb-[73px] xl:mb-[119px] xl:max-w-[257px] xl:text-48med">
            {pageText(content?.title, fallback.title)}
          </h2>
          <p className="mx-auto max-w-[221px] text-center text-16reg xl:max-w-[342px] xl:text-20reg">
            {pageText(content?.text, fallback.text)}
          </p>
        </AnimatedWrapper>
        <div className="hidden md:block md:w-[calc(100%-345px)] xl:w-[calc(100%-475px)]">
          <SmartToursSwiper toursList={tours} />
        </div>
        <AnimatedArrow />
      </div>
      <div className="md:hidden">
        <SmartToursSwiper toursList={tours} />
      </div>
    </section>
  );
}
