import type { SiteContacts } from "@/entities/site-content";

export default function Schedule({ contacts }: { contacts: SiteContacts | null }) {
  if (!contacts?.working && !contacts?.weekend) {
    return null;
  }

  const { working, weekend } = contacts;

  return (
    <div className="mx-auto mb-8 max-w-[246px] text-white md:mx-0 md:max-w-full">
      <h3 className="mb-3 text-16med xl:text-20med">Графік роботи</h3>
      <p className="max-w-[246px] text-14reg">{working}</p>
      <p className="max-w-[246px] text-14reg">{weekend}</p>
    </div>
  );
}
