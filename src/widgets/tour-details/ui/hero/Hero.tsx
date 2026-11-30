import Image from "next/image";
import { getDayWord } from "@/shared/lib/index";
import { Tour } from "@/entities/tour/index";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { MainButton } from "@/shared/ui/index";
import { Container } from "@/shared/ui/index";
import BookingWithButton from "../../../../components/shared/booking/BookingWithButton";

interface HeroProps {
  tour: Tour;
  companyName: string | undefined;
  email: string | undefined;
  phone: string | undefined;
  preview?: boolean;
  missingDuration?: boolean;
}

export default function Hero({
  tour,
  preview = false,
  missingDuration = false,
  ...userData
}: HeroProps) {
  const { title, duration, heroImages, programUpload } = tour;
  const hasLowerImages = Boolean(heroImages.left || heroImages.right);

  return (
    <section className="mb-[148px] pt-6 xl:mb-[180px] xl:pt-[18px]">
      <Container>
        <div className="flex flex-col gap-x-5 gap-y-8 md:flex-row md:items-stretch md:justify-between">
          <div
            className={`flex flex-col justify-between ${heroImages.main ? "md:w-[40.6%]" : "w-full"}`}
          >
            <div>
              <AnimatedWrapper
                as="h1"
                animation={fadeInAnimation({ y: 30 })}
                className="mb-[9px] text-24bold xl:mb-[18px] xl:text-40bold"
              >
                {title}
              </AnimatedWrapper>
              <AnimatedWrapper
                as="p"
                animation={fadeInAnimation({ y: 30 })}
                className="mb-8 text-16semi xl:text-20semi"
              >
                {preview && missingDuration ? (
                  "Тривалість ще не додано"
                ) : (
                  <>
                    {duration}&nbsp;{getDayWord(duration)}
                  </>
                )}
              </AnimatedWrapper>
            </div>
            <div className="flex flex-col gap-2 md:mb-6 xl:flex-row">
              {!preview && (
                <BookingWithButton
                  {...userData}
                  tour={tour}
                  buttonStyles="w-full xl:w-[198px] h-12 text-14med"
                />
              )}
              {(!preview || programUpload?.url) && (
                <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.4 })}>
                  <a
                    href={programUpload?.url || ""}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    <MainButton
                      variant="ghost black"
                      className="h-12 w-full text-14med xl:w-[249px]"
                    >
                      Завантажити програму туру
                    </MainButton>
                  </a>
                </AnimatedWrapper>
              )}
            </div>
          </div>
          {heroImages.main && (
            <AnimatedWrapper
              animation={fadeInAnimation({ x: 30, delay: 0.4 })}
              className="relative h-[184px] w-full overflow-hidden rounded-[12px] md:h-auto md:w-[57.6%] md:flex-1"
            >
              <picture>
                <source
                  media="(max-width: 767px)"
                  srcSet={heroImages.main.mobileUrl || heroImages.main.url}
                />
                <Image
                  src={heroImages.main.url}
                  alt={heroImages.main.alt}
                  fill
                  sizes="100vw"
                  className="h-full w-full object-cover"
                />
              </picture>
            </AnimatedWrapper>
          )}
        </div>
        {hasLowerImages && (
          <div className="mt-4 flex flex-col gap-y-4 md:mt-5 md:flex-row md:gap-x-5">
            {heroImages.left && (
              <AnimatedWrapper
                animation={fadeInAnimation({ x: -30, delay: 0.8 })}
                className={`relative w-full ${heroImages.right ? "md:w-[40.6%]" : "md:w-full"} h-[184px] overflow-hidden rounded-[12px] md:h-[244px]`}
              >
                <picture>
                  <source
                    media="(max-width: 767px)"
                    srcSet={heroImages.left.mobileUrl || heroImages.left.url}
                  />
                  <Image
                    src={heroImages.left.url}
                    alt={heroImages.left.alt}
                    fill
                    sizes="100vw"
                    className="h-full w-full object-cover"
                  />
                </picture>
              </AnimatedWrapper>
            )}
            {heroImages.right && (
              <AnimatedWrapper
                animation={fadeInAnimation({ x: 30, delay: 0.8 })}
                className={`relative w-full ${heroImages.left ? "md:w-[57.6%]" : "md:w-full"} h-[184px] overflow-hidden rounded-[12px] md:h-[244px]`}
              >
                <picture>
                  <source
                    media="(max-width: 767px)"
                    srcSet={heroImages.right.mobileUrl || heroImages.right.url}
                  />
                  <Image
                    src={heroImages.right.url}
                    alt={heroImages.right.alt}
                    fill
                    sizes="100vw"
                    className="h-full w-full object-cover"
                  />
                </picture>
              </AnimatedWrapper>
            )}
          </div>
        )}
      </Container>
    </section>
  );
}
