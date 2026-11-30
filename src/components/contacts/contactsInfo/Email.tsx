import type { SiteContacts } from "@/entities/site-content";

export default function Email({ contacts }: { contacts: SiteContacts | null }) {
  if (!contacts?.email) {
    return null;
  }

  return (
    <div className="rounded-[12px] bg-white px-10 py-8 shadow-card">
      <h3 className="mb-3 text-24semi">Email</h3>
      <a
        href={`mailto:${contacts.email}`}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="text-16reg transition duration-300 ease-in-out focus-visible:text-main xl:hover:text-main"
        aria-label="email"
      >
        {contacts.email}
      </a>
    </div>
  );
}
