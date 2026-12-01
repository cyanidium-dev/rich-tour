import { getSiteContacts } from "@/entities/site-content/server";
import { ContactsInfo } from "@/widgets/contacts-info";
import { ContactsIntro as Hero } from "@/widgets/contacts-intro";

export default async function ContactsPage() {
  const contacts = await getSiteContacts();
  return (
    <>
      <Hero />
      <ContactsInfo contacts={contacts} />
    </>
  );
}
