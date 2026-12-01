import { getSiteContacts } from "@/shared/api/server";
import type { SiteContacts } from "@/entities/site-content";
import { ContactsInfo } from "@/widgets/contacts-info";
import { ContactsIntro as Hero } from "@/widgets/contacts-intro";

export default async function ContactsPage() {
  const contacts = await getSiteContacts<SiteContacts>();
  return (
    <>
      <Hero />
      <ContactsInfo contacts={contacts} />
    </>
  );
}
