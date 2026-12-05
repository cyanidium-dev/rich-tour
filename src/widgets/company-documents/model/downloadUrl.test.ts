import { expect, it } from "vitest";

import { documentsDownloadUrl } from "./downloadUrl";

it("asks the Sanity CDN to download the file under its original name", () => {
  expect(documentsDownloadUrl(" https://cdn.sanity.io/files/project/production/all.zip ")).toBe(
    "https://cdn.sanity.io/files/project/production/all.zip?dl=",
  );
});

it("keeps another HTTPS address as it is", () => {
  expect(documentsDownloadUrl("https://files.example.invalid/all.pdf")).toBe(
    "https://files.example.invalid/all.pdf",
  );
});

it.each([
  undefined,
  null,
  "",
  "   ",
  "/files/all.zip",
  "http://cdn.sanity.io/files/all.zip",
  "not a url",
])("has no link for %j", (value) => {
  expect(documentsDownloadUrl(value)).toBeUndefined();
});
