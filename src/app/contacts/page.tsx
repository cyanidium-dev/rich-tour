import { readOptional } from "@/shared/lib";
import { getContactsPage, getSiteContacts } from "@/entities/site-content/server";
import { ContactsInfo } from "@/widgets/contacts-info";
import { ContactsIntro as Hero } from "@/widgets/contacts-intro";

export default async function ContactsPage() {
  const [contacts, content] = await Promise.all([
    // Without settings the block shows no phones, address, email or social links.
    readOptional("Site contacts", () => getSiteContacts(), null),
    getContactsPage(),
  ]);
  return (
    <>
      <Hero content={content?.hero} />
      <ContactsInfo contacts={contacts} gallery={content?.gallery} />
    </>
  );
}
