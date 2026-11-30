"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import type { AccountMenuProps } from "../model/types";
import MenuContent from "./content/MenuContent";
import TabMenu from "./TabMenu";

export default function Menu(props: AccountMenuProps) {
  const variant = props.variant ?? "agent";
  const router = useRouter();
  const searchParams = useSearchParams();
  const menu = searchParams.get("menu") || "orders";

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (!params.get("menu")) {
      params.set("menu", "orders");
    }
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);

  return (
    <section className="mb-[148px] xl:mb-[180px]">
      <TabMenu activeTab={menu} variant={variant} />
      <MenuContent {...props} />
    </section>
  );
}
