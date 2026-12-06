import "server-only";

export { getSiteContacts } from "./api/getSiteContacts";
export { getFaq, getDocuments, getTeam, getSiteSettings } from "./api/content";
export {
  getAboutPage,
  getContactsPage,
  getCorporatePage,
  getHomePage,
  getStepPage,
} from "./api/pages";
