import type { SiteContacts } from "@/shared/config";
import { footerPhoneRegex } from "@/regex/regex";

export default function Contacts({ contacts }: { contacts: SiteContacts | null }) {
  const phoneNumbers = [contacts?.phone_1, contacts?.phone_2, contacts?.phone_3].filter(
    (number): number is string => Boolean(number),
  );
  return (
    <ul className="mx-auto flex max-w-[240px] flex-col gap-y-8 text-white md:m-0 md:max-w-full">
      {!contacts?.address ? null : (
        <li>
          <h3 className="mb-3 text-16med xl:text-20med">Адреса</h3>
          <a
            href={contacts.map || undefined}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="block max-w-[186px] text-14reg transition duration-300 ease-in-out focus-visible:text-main xl:hover:text-main"
            aria-label="address"
          >
            {contacts.address}
          </a>
        </li>
      )}
      {!phoneNumbers.length ? null : (
        <li>
          <h3 className="mb-3 text-16med xl:text-20med">Номери</h3>
          <ul className="flex flex-col gap-y-2 text-14reg">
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
        </li>
      )}
      {!contacts?.email ? null : (
        <li>
          <h3 className="mb-3 text-16med xl:text-20med">Email</h3>
          <a
            href={`mailto:${contacts.email}`}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-14reg transition duration-300 ease-in-out focus-visible:text-main xl:hover:text-main"
            aria-label="email"
          >
            {contacts.email}
          </a>
        </li>
      )}
    </ul>
  );
}
