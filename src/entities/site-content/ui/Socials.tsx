import { cn } from "@/shared/lib";
import { FacebookIcon, InstagramIcon } from "@/shared/ui";

import type { SiteContacts } from "../model/types";
import SocialItem from "./SocialItem";

type SocialsProps = {
  contacts: SiteContacts | null;
  className?: string;
};

export default function Socials({ contacts, className }: SocialsProps) {
  if (!contacts?.instagram && !contacts?.facebook) {
    return null;
  }

  const { instagram, facebook } = contacts;

  const socialList = [
    { link: instagram || "", icon: <InstagramIcon /> },
    { link: facebook || "", icon: <FacebookIcon /> },
  ];

  return (
    <ul className={cn("flex items-center gap-x-[14px]", className)}>
      {socialList
        .filter((social) => social.link)
        .map((social, idx) => (
          <SocialItem key={idx} social={social} />
        ))}
    </ul>
  );
}
