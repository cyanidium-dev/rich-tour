import type { SiteContacts } from "@/entities/site-content";

export default function Address({ contacts }: { contacts: SiteContacts | null }) {
  if (!contacts?.address) {
    return null;
  }
  return (
    <div className="rounded-[12px] bg-white px-10 py-8 shadow-card lg:px-8 lg:py-6 xl:h-[225px] xl:px-10 xl:py-8">
      <h3 className="mb-3 text-24semi">Адреса</h3>
      <a
        href={contacts.map || undefined}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="block text-16reg transition duration-300 ease-in-out focus-visible:text-main xl:hover:text-main"
        aria-label="address"
      >
        {contacts.address}
      </a>
    </div>
  );
}
