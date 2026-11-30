import Image from "next/image";

import InstagramIcon from "@/components/shared/icons/InstagramIcon";
import TelegramIcon from "@/components/shared/icons/TelegramIcon";
import TiktokIcon from "@/components/shared/icons/TiktokIcon";

import type { TeamMember } from "./types";

interface TeamCardProps {
  teamMember: TeamMember;
}
const getSocialList = (socials: TeamMember["socials"]) => {
  const socialList: Array<{ link: string; icon: React.ReactNode }> = [];
  const { instagram, telegram, tiktok } = socials;
  if (instagram) {
    socialList.push({ link: instagram, icon: <InstagramIcon className="size-7" /> });
  }
  if (telegram) {
    socialList.push({ link: telegram, icon: <TelegramIcon /> });
  }
  if (tiktok) {
    socialList.push({ link: tiktok, icon: <TiktokIcon /> });
  }
  return socialList;
};

export default function TeamCard({ teamMember }: TeamCardProps) {
  const { photo, name, role, socials } = teamMember;
  // const { instagram, telegram, tiktok } = socials;

  const socialList = getSocialList(socials);

  return (
    <div className="relative flex h-full min-h-[450px] w-full max-w-[325px] flex-col overflow-hidden rounded-[12px] bg-white shadow-card md:min-h-0 md:max-w-[226px] lg:max-w-[228px] xl:max-w-[265px]">
      <div className="absolute top-0 left-0 aspect-[325/346] w-full md:aspect-[265/314]">
        <Image
          src={photo?.url}
          alt={photo?.alt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
      </div>
      <div className="relative z-10 mt-[319px] flex-1 rounded-t-[12px] bg-white py-[19px] md:mt-[166px] lg:mt-[236px] xl:mt-[275px]">
        <h3 className="mb-[6px] text-center text-20semi break-words md:text-16semi lg:text-20semi">
          {name}
        </h3>
        <p className="text-center text-16semi break-words text-main md:text-12semi lg:text-16semi">
          {role}
        </p>
      </div>
      {!socialList || !socialList.length ? null : (
        <ul className="relative z-10 flex items-center justify-center gap-x-4 rounded-b-[12px] bg-main py-2">
          {socialList.map((social, idx) => (
            <li key={idx}>
              <a
                href={social?.link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="block size-7 text-white transition duration-300 ease-in-out focus-visible:text-black active:text-black xl:hover:text-black"
              >
                {social?.icon}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
