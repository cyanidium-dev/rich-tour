import { usePathname, useRouter, useSearchParams } from "next/navigation";

import AnimatedWrapper from "@/components/shared/animation/AnimatedWrapper";
import { fadeInAnimation } from "@/components/shared/animation/animationVariants";
import { clearRememberedCredentials } from "@/lib/auth/rememberedCredentials";

import TabMenuItem from "./TabMenuItem";

interface TabMenuProps {
  activeTab: string;
  variant?: "agent" | "agency";
}

const agentMenuList = [
  { title: "Мої замовлення", value: "orders" },
  { title: "Архів заявок", value: "archive" },
  { title: "Налаштування", value: "settings" },
  { title: "Змінити пароль", value: "change-password" },
  { title: "Вийти з профілю", value: "sign-out" },
];

const agencyMenuList = [
  { title: "Усі замовлення", value: "orders" },
  { title: "Архів заявок", value: "archive" },
  { title: "Налаштування", value: "settings" },
  { title: "Змінити пароль", value: "change-password" },
  { title: "Вийти з профілю", value: "sign-out" },
];

export default function TabMenu({ activeTab, variant = "agent" }: TabMenuProps) {
  const router = useRouter();
  const pathName = usePathname();
  const searchParams = useSearchParams();
  const menuList = variant === "agency" ? agencyMenuList : agentMenuList;

  const handleTabClick = async (menu: { title: string; value: string }) => {
    if (menu.value === "sign-out") {
      clearRememberedCredentials();
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include",
        });
      } finally {
        window.location.href = "/";
      }
      return;
    }

    if (pathName === "/agent" || pathName === "/agency") {
      const params = new URLSearchParams(searchParams.toString());
      params.set("menu", menu.value);
      params.delete("page");
      router.push(`?${params.toString()}`, { scroll: false });
    }
  };

  return (
    <AnimatedWrapper
      as="ul"
      animation={fadeInAnimation({ y: 30, delay: 0.4 })}
      className="menu-scroll mb-6 scrollbar flex scrollbar-thumb-transparent scrollbar-track-transparent gap-x-[14px] overflow-x-auto px-4 scrollbar-h-[2.5px] scrollbar-thumb-rounded-full scrollbar-track-rounded-full xs:px-[25px] sm:mx-[calc((100vw-640px)/2)] sm:max-w-[640px] md:mr-0 md:ml-[calc((100vw-768px)/2)] md:max-w-full md:pr-0 lg:ml-[calc((100vw-1024px)/2)] xl:mb-[40px] xl:ml-[calc((100vw-1280px)/2)] xl:pl-[80px]"
    >
      {menuList.map((menuItem, idx) => (
        <TabMenuItem
          key={idx}
          menuItem={menuItem}
          activeTab={activeTab}
          handleTabClick={() => handleTabClick(menuItem)}
        />
      ))}
    </AnimatedWrapper>
  );
}
