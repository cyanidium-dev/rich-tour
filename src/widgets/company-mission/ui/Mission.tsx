import Image from "next/image";

import { pageImage, pageText } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { AboutPageContent } from "@/entities/site-content";

import { missionFallback } from "../model/content";
import AnimatedArrowDesk from "./AnimatedArrowDesk";
import AnimatedArrowMob from "./AnimatedArrowMob";

export default function Mission({
  content,
}: {
  content?: AboutPageContent["mission"] | undefined;
}) {
  const fallback = missionFallback;

  return (
    <section className="section-spacing">
      <Container className="relative">
        <AnimatedArrowMob />
        <AnimatedArrowDesk />
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ x: -30 })}
          className="mb-4 text-center text-36med xl:text-40med"
        >
          {pageText(content?.title, fallback.title)}
        </AnimatedWrapper>
        <AnimatedWrapper
          as="p"
          animation={fadeInAnimation({ x: 30 })}
          className="mx-auto mb-[60px] max-w-[301px] text-center text-16reg xl:mb-16 xl:max-w-[353px] xl:text-18reg"
        >
          {pageText(content?.text, fallback.text)}
        </AnimatedWrapper>
        <div className="flex flex-col gap-x-5 gap-y-12 md:flex-row">
          <div className="md:w-[45%] xl:w-[40.6%]">
            <AnimatedWrapper
              as="p"
              animation={fadeInAnimation({ x: -30, delay: 0.4 })}
              className="mb-8"
            >
              {
                // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The first mission block can be missing from an older Sanity page document.
                pageText(content?.first?.text, fallback.first.text)
              }
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ x: -30, delay: 0.4 })}
              className="relative h-[184px] w-full overflow-hidden rounded-xl"
            >
              <Image
                // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The first mission block can be missing from an older Sanity page document.
                src={pageImage(content?.first?.image, fallback.first.image)}
                alt="sea"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </AnimatedWrapper>
          </div>
          <div className="flex flex-col gap-y-8 md:w-[53.2%] md:flex-col-reverse xl:w-[57.6%]">
            <AnimatedWrapper
              as="p"
              animation={fadeInAnimation({ x: 30, delay: 0.4 })}
              className="lg:max-w-[478px]"
            >
              {
                // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The second mission block can be missing from an older Sanity page document.
                pageText(content?.second?.text, fallback.second.text)
              }
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ x: 30, delay: 0.4 })}
              className="relative h-[222px] w-full overflow-hidden rounded-xl"
            >
              <Image
                // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The second mission block can be missing from an older Sanity page document.
                src={pageImage(content?.second?.image, fallback.second.image)}
                alt="airplane"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-right md:object-[center_22%]"
              />
            </AnimatedWrapper>
          </div>
        </div>
      </Container>
    </section>
  );
}
