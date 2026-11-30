import AnimatedListItem from "@/components/shared/animation/AnimatedListItem";
import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";

interface PointItemProps {
  point: string;
  idx: number;
}

export default function PointItem({ point, idx }: PointItemProps) {
  const isEven = idx % 2 === 0;

  return (
    <AnimatedListItem className={`relative flex w-fit flex-col items-center`}>
      {/* Текст над або під кружечком */}
      <div
        className={`mb-[14px] xl:absolute ${isEven ? "xl:bottom-full xl:mb-[14px]" : "xl:top-full xl:mt-[14px]"} `}
      >
        <p className="rounded-full border border-black bg-white px-8 py-2 text-18reg whitespace-nowrap xl:px-5 xl:text-12reg">
          {point}
        </p>
      </div>

      {/* Кружечок на лінії */}
      <AnimatedWrapper
        animation={fadeInAnimation({ scale: 0.9 })}
        className="z-10 size-4 rounded-full bg-main"
      />
    </AnimatedListItem>
  );
}
