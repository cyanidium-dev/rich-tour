import { expect, it } from "vitest";

import { sanityCdnUrl } from "./cdnUrl";

it("parses a trimmed Sanity CDN address with any path, port and query", () => {
  expect(sanityCdnUrl(" https://cdn.sanity.io/images/p/d/a-1x1.jpg?w=10 ")?.toString()).toBe(
    "https://cdn.sanity.io/images/p/d/a-1x1.jpg?w=10",
  );
  expect(sanityCdnUrl("https://cdn.sanity.io:8443/files/a.zip")?.port).toBe("8443");
});

it.each([
  undefined,
  null,
  "",
  "   ",
  "not a url",
  "/images/a.jpg",
  "http://cdn.sanity.io/images/a.jpg",
  "https://files.example.invalid/a.jpg",
  "https://cdn.sanity.io.example.invalid/a.jpg",
  "https://fixture:fixture@cdn.sanity.io/images/a.jpg",
  "https://fixture@cdn.sanity.io/images/a.jpg",
])("refuses %j", (value) => {
  expect(sanityCdnUrl(value)).toBeUndefined();
});
