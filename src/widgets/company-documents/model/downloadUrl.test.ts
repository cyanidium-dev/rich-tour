import { expect, it } from "vitest";

import { documentsDownloadUrl } from "./downloadUrl";

it("asks the Sanity CDN to download the file under its original name", () => {
  expect(documentsDownloadUrl(" https://cdn.sanity.io/files/project/production/all.zip ")).toBe(
    "https://cdn.sanity.io/files/project/production/all.zip?dl=",
  );
});

it("replaces an existing download name and keeps other parameters", () => {
  expect(documentsDownloadUrl("https://cdn.sanity.io/files/all.zip?dl=old.zip&v=2")).toBe(
    "https://cdn.sanity.io/files/all.zip?dl=&v=2",
  );
});

it.each([
  undefined,
  null,
  "",
  "   ",
  "/files/all.zip",
  "http://cdn.sanity.io/files/all.zip",
  "https://files.example.invalid/all.pdf",
  "https://cdn.sanity.io.example.invalid/files/all.zip",
  "https://cdn.sanity.io/",
  "https://cdn.sanity.io/images/project/production/a-10x10.jpg",
  "https://fixture@cdn.sanity.io/files/all.zip",
  "not a url",
])("has no link for %j", (value) => {
  expect(documentsDownloadUrl(value)).toBeUndefined();
});
