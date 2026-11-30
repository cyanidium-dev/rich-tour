import Image from "next/image";

import { Container } from "@/shared/ui/index";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

import AnimatedArrow from "./AnimatedArrow";
import BenefitsList from "./BenefitsList";

export default function Benefits() {
  return (
    <section className="relative mb-[148px] xl:mb-[180px]">
      <AnimatedArrow />
      <Container className="gap-x-5 md:flex">
        <div className="mb-10 md:mb-0 md:w-[40.6%]">
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30 })}
            className="mb-7 md:mb-12 lg:mb-[44px] xl:mb-7"
          >
            <Image
              src="/images/home/benefits/imageFirst.webp"
              alt="man with luggage"
              width={910}
              height={690}
            />
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            as="h2"
            className="mb-[14px] max-w-[269px] text-36med xl:mb-5 xl:max-w-[389px] xl:text-48med"
          >
            Чому обирають нас
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            as="p"
            className="max-w-[269px] text-14reg xl:max-w-[455px] xl:text-20reg"
          >
            Обираючи нас, ви обираєте якісний сервіс, комфорт та незабутні враження!
          </AnimatedWrapper>
        </div>
        <div className="md:w-[57.6%]">
          <BenefitsList />
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 0.8 })}
            className="rounded-[12px] p-5 shadow-benefits xl:py-[22px]"
          >
            <div className="items-center gap-5 md:flex">
              <div className="mb-5 h-[94px] w-full overflow-hidden rounded-[6px] md:mb-0 md:min-h-full md:w-[56px] lg:w-[146px]">
                <Image
                  src="/images/home/benefits/imageSecond.webp"
                  alt="sea"
                  width={570}
                  height={188}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="lg:w-[calc(100%-166px] w-[calc(100%-76px)]">
                <h3 className="mb-2 text-20med text-main xl:text-24med">Експертність у туризмі</h3>
                <p className="text-14light">
                  Наші досвідчені фахівці розробляють унікальні маршрути, враховуючи всі ваші
                  побажання та інтереси. Ми знаємо, як зробити вашу подорож незабутньою!
                </p>
              </div>
            </div>
          </AnimatedWrapper>
          <AnimatedWrapper
            animation={fadeInAnimation({ y: 30, delay: 1.2 })}
            className="mt-5 hidden md:block"
          >
            <Image
              src="/images/home/benefits/imageThird.webp"
              alt="airplane"
              width={1290}
              height={428}
            />
          </AnimatedWrapper>
        </div>
      </Container>
    </section>
  );
}
