import Image from "next/image";

import { cn } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation } from "@/shared/ui";
import type { Tour } from "@/entities/tour";

import AnimatedArrowDesk from "./AnimatedArrowDesk";
import Calendar from "./Calendar";

type TourCostProps = {
  isLogin: boolean;
  tour: Tour;
  companyName: string | undefined;
  email: string | undefined;
  phone: string | undefined;
  preview?: boolean;
  missingDate?: boolean | undefined;
};

export default function TourCost({
  isLogin,
  tour,
  preview = false,
  missingDate = false,
  ...userData
}: TourCostProps) {
  const { costImages } = tour;
  const tallImage = isLogin ? undefined : costImages.tall;

  return (
    <section className="section-spacing">
      <Container
        className={cn(
          "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]",
          tallImage && "lg:grid-cols-3",
          "items-stretch gap-x-5 xl:gap-x-10",
        )}
      >
        <div className="hidden min-w-0 flex-col justify-between md:flex">
          <AnimatedWrapper
            as="h2"
            animation={fadeInAnimation({ y: 30 })}
            className="mb-5 text-40med"
          >
            Вартість туру
          </AnimatedWrapper>
          <AnimatedWrapper
            as="p"
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            className="mb-[30px] text-16reg"
          >
            Вказана за 1 особу та залежить від обраної вами дати
          </AnimatedWrapper>
          {costImages.short && (
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30, delay: 0.8 })}
              className="relative h-[544px] overflow-hidden rounded-xl"
            >
              <Image
                src={costImages.short.url}
                alt={costImages.short.alt}
                fill
                sizes="30vw"
                className="object-cover"
              />
            </AnimatedWrapper>
          )}
        </div>
        {preview && missingDate ? (
          <div className="rounded-[28px] border border-black p-8 text-center">
            Дату виїзду ще не додано
          </div>
        ) : (
          <Calendar isLogin={isLogin} tour={tour} preview={preview} {...userData} />
        )}
        {tallImage && (
          <div className="relative hidden h-[702px] min-w-0 lg:block">
            <AnimatedArrowDesk />
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30, delay: 0.4 })}
              viewport={{ once: true, amount: 0.4 }}
              className="relative h-[702px] overflow-hidden rounded-xl"
            >
              <Image
                src={tallImage.url}
                alt={tallImage.alt}
                fill
                sizes="30vw"
                className="object-cover"
              />
            </AnimatedWrapper>
          </div>
        )}
      </Container>
    </section>
  );
}
