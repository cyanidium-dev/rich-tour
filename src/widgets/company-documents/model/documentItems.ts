import type { AllDocQueryResult } from "@/shared/api";

import type { Document } from "./types";

// Sanity returns a null asset when the document file is missing; such a document is skipped.
export function toDocumentItems(documents: AllDocQueryResult | null): Document[] {
  return (documents ?? []).flatMap(({ name, doc }) =>
    doc.asset ? [{ image: { url: doc.asset.url, alt: name } }] : [],
  );
}
