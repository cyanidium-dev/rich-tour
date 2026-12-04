import { cn } from "@/shared/lib";
import type { Category } from "@/entities/tour";

type TabMenuItemProps = {
  category: Category;
  activeTab: string;
  onClick: () => void;
};

export default function TabMenuItem({ category, activeTab, onClick }: TabMenuItemProps) {
  const { _id, title } = category;

  return (
    <li>
      <button
        onClick={onClick}
        className={cn(
          "flex w-full items-center justify-center rounded-full border px-4 py-[14px] text-14med sm:px-[27px] md:w-fit",
          activeTab === _id ? "border-main bg-main text-white" : "border-black bg-white text-black",
          "transition duration-300 ease-in-out focus-visible:border-main focus-visible:bg-main focus-visible:text-white focus-visible:brightness-[135%] xl:hover:border-main xl:hover:bg-main xl:hover:text-white xl:hover:brightness-[135%]",
        )}
      >
        {title}
      </button>
    </li>
  );
}
