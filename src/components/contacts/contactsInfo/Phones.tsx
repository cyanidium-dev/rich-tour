import type { SiteContacts } from "@/shared/config";
import { footerPhoneRegex } from "@/regex/regex";

export default function Phones({ contacts }: { contacts: SiteContacts | null }) {
  const phoneNumbers = [contacts?.phone_1, contacts?.phone_2, contacts?.phone_3].filter(
    (number): number is string => Boolean(number),
  );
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
              href={`tel:+${number.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label="phone number"
              className="transition duration-300 ease-in-out focus-visible:text-main lg:hover:text-main"
            >
              {number.replace(footerPhoneRegex, "($1) $2 $3 $4")}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
