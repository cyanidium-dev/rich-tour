import { formatContactPhone, getContactPhoneNumbers, getPhoneHref } from "@/entities/site-content";
import type { SiteContacts } from "@/entities/site-content";

export default function Phones({ contacts }: { contacts: SiteContacts | null }) {
  const phoneNumbers = getContactPhoneNumbers(contacts);
  if (!phoneNumbers.length) {
    return null;
  }

  return (
    <div className="rounded-[12px] bg-white px-10 py-8 shadow-card">
      <h3 className="mb-3 text-24semi">Номери</h3>
      <ul className="flex flex-col gap-y-2 text-16reg">
        {phoneNumbers.map((number, idx) => (
          <li key={idx}>
            <a
              href={getPhoneHref(number)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label="phone number"
              className="transition duration-300 ease-in-out focus-visible:text-main lg:hover:text-main"
            >
              {formatContactPhone(number)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
