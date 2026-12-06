import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import Documents from "./Documents";

const data = vi.hoisted(() => ({
  documents: [] as { _id: string; name: string; doc: { asset: { url: string } | null } }[],
  settings: null as null | {
    agentContract: null;
    touristContract: null;
    telegram: null;
    allDocuments: { asset: { url: string } | null } | null;
  },
  settingsError: null as Error | null,
  documentsError: null as Error | null,
}));
vi.mock("@/entities/site-content/server", () => ({
  getDocuments: async () => {
    if (data.documentsError) throw data.documentsError;
    return data.documents;
  },
  getSiteSettings: async () => {
    if (data.settingsError) throw data.settingsError;
    return data.settings;
  },
}));
vi.mock("./DocumentsSwiper", () => ({
  default: ({ items }: { items: unknown[] }) => <div data-carousel={items.length} />,
}));

const settings = (allDocuments: { asset: { url: string } | null } | null) => ({
  agentContract: null,
  touristContract: null,
  telegram: null,
  allDocuments,
});

beforeEach(() => {
  data.documents = [
    { _id: "doc-1", name: "Ліцензія", doc: { asset: { url: "https://cdn.sanity.io/l.jpg" } } },
  ];
  data.settings = null;
  data.settingsError = null;
  data.documentsError = null;
});

async function render() {
  return renderToStaticMarkup(await Documents());
}

it("links the download button to the uploaded documents file", async () => {
  data.settings = settings({ asset: { url: "https://cdn.sanity.io/files/all.zip" } });
  const html = await render();
  expect(html).toContain('data-carousel="1"');
  expect(html).toMatch(
    /<a href="https:\/\/cdn\.sanity\.io\/files\/all\.zip\?dl=" target="_blank" rel="noopener noreferrer nofollow"/,
  );
  expect(html).toContain("Завантажити документи");
});

it.each([
  ["no settings", null],
  ["no file", settings(null)],
  ["a file without an asset", settings({ asset: null })],
  ["an empty URL", settings({ asset: { url: "" } })],
  ["a blank URL", settings({ asset: { url: "   " } })],
])("keeps the carousel without the button for %s", async (_, value) => {
  data.settings = value;
  const html = await render();
  expect(html).toContain('data-carousel="1"');
  expect(html).not.toContain("Завантажити документи");
  expect(html).not.toContain("<a ");
});

it("shows no section without documents, as before", async () => {
  data.documents = [];
  data.settings = settings({ asset: { url: "https://cdn.sanity.io/files/all.zip" } });
  expect(await render()).toBe("");
});

it("keeps the carousel without the button when site settings cannot be loaded", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  data.settingsError = new Error("Sanity unavailable");
  const html = await render();
  expect(html).toContain('data-carousel="1"');
  expect(html).not.toContain("Завантажити документи");
  expect(log).toHaveBeenCalledOnce();
  expect(log.mock.calls[0]?.[0]).toBe("Documents file could not be loaded:");
  log.mockRestore();
});

it("shows no section without documents even when site settings cannot be loaded", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  data.documents = [];
  data.settingsError = new Error("Sanity unavailable");
  expect(await render()).toBe("");
  log.mockRestore();
});

it("hides the section when the documents cannot be loaded", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  data.documentsError = new Error("Sanity unavailable");
  data.settings = settings({ asset: { url: "https://cdn.sanity.io/files/all.zip" } });
  expect(await render()).toBe("");
  expect(log).toHaveBeenCalledOnce();
  expect(log.mock.calls[0]?.[0]).toBe("Documents could not be loaded:");
  log.mockRestore();
});
