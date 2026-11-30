import type { SiteContacts } from "@/entities/site-content";
import { Socials } from "@/entities/site-content";

export default function SocialList({ contacts }: { contacts: SiteContacts | null }) {
  if (!contacts?.instagram && !contacts?.facebook) return null;
  return (
    <div className="top-0 z-10 rounded-[12px] bg-white px-10 py-8 shadow-card lg:absolute lg:left-[-72px] lg:aspect-[265/168] lg:w-[146%] xl:left-[-95px] xl:w-[156%]">
      <h3 className="mb-3 max-w-[129px] text-24semi">Соціальні мережі</h3>
      <Socials contacts={contacts} className="text-black" />
    </div>
  );
}
