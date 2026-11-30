import type { ReactNode } from "react";

interface SocialItemProps {
  social: { link: string; icon: ReactNode };
}

export default function SocialItem({ social }: SocialItemProps) {
  const { link, icon } = social;

  return (
    <li>
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="text-inherit transition duration-300 ease-in-out focus-visible:text-main active:text-main xl:hover:text-main"
      >
        {icon}
      </a>
    </li>
  );
}
