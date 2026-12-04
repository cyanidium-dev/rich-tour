import { useEffect, useRef } from "react";

import { cn } from "@/shared/lib";

type TabMenuItemProps = {
  menuItem: { title: string; value: string };
  activeTab: string;
  handleTabClick: () => void;
};

export default function TabMenuItem({ menuItem, activeTab, handleTabClick }: TabMenuItemProps) {
  const { title, value } = menuItem;
  const itemRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (value === activeTab && itemRef.current) {
      const item = itemRef.current;
      const itemRect = item.getBoundingClientRect();
      const container = item.parentElement;
      const containerRect = container?.getBoundingClientRect();

      if (
        containerRect &&
        (itemRect.left < containerRect.left || itemRect.right > containerRect.right)
      ) {
        item.scrollIntoView({
          inline: "center",
          block: "nearest",
        });
      }
    }
  }, [value, activeTab]);

  return (
    <li ref={itemRef}>
      <button
        onClick={handleTabClick}
        className={cn(
          "flex h-12 items-center justify-center rounded-full border px-12 text-14med text-nowrap",
          activeTab === value
            ? "border-main bg-main text-white"
            : `bg-white ${
                value === "sign-out" ? "border-main text-main" : "border-black text-black"
              }`,
          "transition duration-300 ease-in-out focus-visible:border-main focus-visible:bg-main focus-visible:text-white focus-visible:brightness-[135%] xl:hover:border-main xl:hover:bg-main xl:hover:text-white xl:hover:brightness-[135%]",
        )}
      >
        {title}
      </button>
    </li>
  );
}
