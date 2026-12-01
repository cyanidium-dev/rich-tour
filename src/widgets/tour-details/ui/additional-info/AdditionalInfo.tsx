import Image from "next/image";

import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";
import { Container } from "@/shared/ui/index";

import addionalInfoArrowDeskImage from "../../assets/addional-info-arrow-desk.svg";
import addionalInfoArrowMobImage from "../../assets/addional-info-arrow-mob.svg";
import styles from "./AdditionalInfo.module.css";

export default function AdditionalInfo({ text }: { text: string }) {
  const items = text
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <section className="relative mb-[148px] xl:mb-[180px]">
      <Container className="md:flex md:justify-end">
        <Image
          alt="additional info arrow"
          width={648}
          height={173}
          className="absolute top-[-35px] left-[-12px] z-20 hidden h-[173px] w-[648px] md:block"
          src={addionalInfoArrowDeskImage}
        />
        <Image
          alt="additional info arrow"
          width={152}
          height={222}
          className="absolute top-[-30px] right-[0px] z-20 md:hidden"
          src={addionalInfoArrowMobImage}
        />
        <div className="max-w-[480px]">
          <AnimatedWrapper
            as="h2"
            animation={fadeInAnimation({ y: 30 })}
            className="mb-5 text-40med"
          >
            Додаткова інформація
          </AnimatedWrapper>
          <AnimatedWrapper
            as="ul"
            animation={fadeInAnimation({ y: 30, delay: 0.4 })}
            className={styles.list}
          >
            {items.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </AnimatedWrapper>
        </div>
      </Container>
    </section>
  );
}
