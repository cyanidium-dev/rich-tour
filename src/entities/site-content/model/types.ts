import type {
  AboutPageQueryResult,
  ContactsPageQueryResult,
  CorporatePageQueryResult,
  HomePageQueryResult,
  SiteContactsQueryResult,
  StepPageQueryResult,
} from "@/shared/api";

export type SiteContacts = NonNullable<SiteContactsQueryResult>;

// Page documents as the site reads them; a missing document is null.
export type HomePageContent = NonNullable<HomePageQueryResult>;
export type AboutPageContent = NonNullable<AboutPageQueryResult>;
export type ContactsPageContent = NonNullable<ContactsPageQueryResult>;
export type CorporatePageContent = NonNullable<CorporatePageQueryResult>;
export type StepPageContent = NonNullable<StepPageQueryResult>;
