// Shown until the contacts page document in Sanity has this block, and for any missing photo.
// The content migration script (scripts/page-content.mts) uploads the same photos.
import first from "../assets/contacts/contactsInfo/imageOne.webp";
import third from "../assets/contacts/contactsInfo/imageThree.webp";
import second from "../assets/contacts/contactsInfo/imageTwo.webp";

export const galleryFallback = { first, second, third };
