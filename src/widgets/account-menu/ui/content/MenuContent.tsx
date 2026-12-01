"use client";

import { useSearchParams } from "next/navigation";

import AgencySettingsContent from "@/widgets/account-menu/ui/agency/AgencySettingsContent";

import type { AccountMenuProps } from "../../model/types";
import ChangePasswordContent from "./ChangePasswordContent";
import SettingsContent from "./SettingsContent";

export default function MenuContent(props: AccountMenuProps) {
  const searchParams = useSearchParams();
  const menu = searchParams.get("menu") || "orders";

  switch (menu) {
    case "orders":
      return props.activeOrders;
    case "archive":
      return props.archivedOrders;
    case "settings":
      return props.variant === "agency" ? (
        <AgencySettingsContent user={props.user} />
      ) : (
        <SettingsContent user={props.user} />
      );
    case "change-password":
      return <ChangePasswordContent />;
    case "sign-out":
      return null;
    default:
      return null;
  }
}
