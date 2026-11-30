import { getSiteContacts } from "@/shared/api/server";
import type { SiteContacts } from "@/entities/site-content";
import ContactsInfo from "@/components/contacts/contactsInfo/ContactsInfo";
import Hero from "@/components/contacts/hero/Hero";

export default async function ContactsPage() {
  const contacts = await getSiteContacts<SiteContacts>();
  return (
    <>
      <Hero />
      <ContactsInfo contacts={contacts} />
    </>
  );
}
