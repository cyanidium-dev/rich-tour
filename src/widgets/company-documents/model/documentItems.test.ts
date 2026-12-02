import { expect, it } from "vitest";

import { toDocumentItems } from "./documentItems";

it("maps documents to images named after the document", () => {
  expect(
    toDocumentItems([{ _id: "doc-1", name: "Ліцензія", doc: { asset: { url: "/licence.jpg" } } }]),
  ).toEqual([{ image: { url: "/licence.jpg", alt: "Ліцензія" } }]);
});

it("skips a document whose file asset is missing (null) and accepts no documents", () => {
  expect(toDocumentItems([{ _id: "doc-2", name: "Без файлу", doc: { asset: null } }])).toEqual([]);
  expect(toDocumentItems(null)).toEqual([]);
});
