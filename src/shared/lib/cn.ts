import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Theme names from src/app/globals.css that tailwind-merge cannot guess.
 * Without them text-14reg reads as a text color and shadow-card as a shadow color,
 * so cn("text-14reg", "text-main") would drop the text style. A test keeps these
 * lists equal to the @theme in globals.css.
 */
export const siteTheme = {
  text: [
    "9reg",
    "10reg",
    "10med",
    "10semi",
    "10bold",
    "12light",
    "12reg",
    "12med",
    "12semi",
    "12bold",
    "14light",
    "14reg",
    "14med",
    "14semi",
    "16light",
    "16reg",
    "16med",
    "18reg",
    "18med",
    "16semi",
    "20reg",
    "20med",
    "20semi",
    "24reg",
    "24med",
    "24semi",
    "24bold",
    "28med",
    "32med",
    "32semi",
    "32bold",
    "36med",
    "40med",
    "40semi",
    "40bold",
    "48med",
    "52semi",
    "64semi",
  ],
  shadow: ["benefits", "card", "pagination", "category"],
  backgroundImage: ["hero", "inspiration"],
  breakpoint: ["xs"],
  font: ["montserrat"],
  animate: ["rotation"],
};

const twMerge = extendTailwindMerge<"section-spacing">({
  extend: {
    theme: {
      text: siteTheme.text,
      shadow: siteTheme.shadow,
      breakpoint: siteTheme.breakpoint,
      font: siteTheme.font,
      animate: siteTheme.animate,
    },
    classGroups: {
      "bg-image": [{ bg: siteTheme.backgroundImage }],
      "section-spacing": ["section-spacing"],
    },
    conflictingClassGroups: {
      // section-spacing sets only margin-bottom: it replaces an earlier mb-*, but an earlier
      // m-* or my-* keeps its other sides. A later m-*, my-* or mb-* replaces it.
      "section-spacing": ["mb"],
      m: ["section-spacing"],
      my: ["section-spacing"],
      mb: ["section-spacing"],
    },
  },
});

/**
 * Joins class names and resolves Tailwind conflicts: of two classes for the same
 * property the later one wins, so a className passed from outside overrides the
 * component's own class.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
