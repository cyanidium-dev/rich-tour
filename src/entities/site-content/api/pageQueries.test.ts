import { expect, it } from "vitest";

import {
  aboutPageQuery,
  contactsPageQuery,
  corporatePageQuery,
  homePageQuery,
  stepPageQuery,
} from "./pageQueries";

// The page queries use a small part of GROQ: a field is projected only by its own name, as
// `name`, `name { … }`, `name[] { … }` or `asset->{ … }`. This parser reads that part and refuses
// anything else, such as an alias (`"third": first { … }`) that would show one photo in place of
// another. The result is compared with the fields of each page, one path at a time.

type Node = { name: string; array: boolean; deref: boolean; children: Node[] | undefined };

function tokens(text: string): string[] {
  return text.match(/[A-Za-z_]\w*|\[\]|->|[{},]|\S/g) ?? [];
}

function parseProjection(list: string[]): Node[] {
  if (list.shift() !== "{") throw new Error("Expected {");
  const nodes: Node[] = [];
  for (;;) {
    const name = list.shift() ?? "";
    if (!/^[A-Za-z_]\w*$/.test(name)) throw new Error(`Unexpected "${name}"`);
    const array = list[0] === "[]" && Boolean(list.shift());
    const deref = list[0] === "->" && Boolean(list.shift());
    const children = list[0] === "{" ? parseProjection(list) : undefined;
    if (deref && !children) throw new Error(`A reference without a projection at ${name}`);
    nodes.push({ name, array, deref, children });
    const next = list.shift();
    if (next === "}") return nodes;
    if (next !== ",") throw new Error(`Unexpected "${next ?? "end"}" after ${name}`);
  }
}

const imageProjection = "asset->{url,metadata{dimensions{width,height}}}";

function print(nodes: Node[]): string {
  return nodes
    .map(
      ({ name, array, deref, children }) =>
        `${name}${array ? "[]" : ""}${deref ? "->" : ""}${children ? `{${print(children)}}` : ""}`,
    )
    .join(",");
}

function shape(query: string, id: string): Record<string, "text" | "image"> {
  const head = `*[_id == "${id}" && _type == "${id}"][0]`;
  expect(query.startsWith(head)).toBe(true);
  const list = tokens(query.slice(head.length));
  const nodes = parseProjection(list);
  expect(list).toEqual([]);
  const result: Record<string, "text" | "image"> = {};
  const visit = (items: Node[], prefix: string) => {
    for (const node of items) {
      const path = `${prefix}${node.name}${node.array ? "[]" : ""}`;
      if (node.deref) throw new Error(`A reference outside a photo at ${path}`);
      if (!node.children) result[path] = "text";
      else if (print(node.children) === imageProjection) result[path] = "image";
      else visit(node.children, `${path}.`);
    }
  };
  visit(nodes, "");
  return result;
}

it("refuses a projection that reads a photo from another field", () => {
  const swapped = `*[_id == "contactsPage" && _type == "contactsPage"][0]{
    gallery { first { ${imageProjection} }, "third": first { ${imageProjection} } }
  }`;
  expect(() => shape(swapped, "contactsPage")).toThrow('Unexpected """');
});

it("projects every field of the home page from its own place", () => {
  expect(shape(homePageQuery, "homePage")).toEqual({
    "hero.title": "text",
    "hero.text": "text",
    "hero.image": "image",
    "tours.text": "text",
    "benefits.title": "text",
    "benefits.text": "text",
    "benefits.image": "image",
    "benefits.stats[].value": "text",
    "benefits.stats[].label": "text",
    "benefits.card.title": "text",
    "benefits.card.text": "text",
    "benefits.card.image": "image",
    "benefits.imageWide": "image",
    "smartTours.title": "text",
    "smartTours.text": "text",
    "smartTours.image": "image",
    "reviews.text": "text",
    "corporateService.subtitle": "text",
    "corporateService.title": "text",
    "corporateService.text": "text",
    "corporateService.image": "image",
  });
});

it("projects every field of the about page from its own place", () => {
  expect(shape(aboutPageQuery, "aboutPage")).toEqual({
    "hero.title": "text",
    "hero.text": "text",
    "hero.image": "image",
    "mission.title": "text",
    "mission.text": "text",
    "mission.first.text": "text",
    "mission.first.image": "image",
    "mission.second.text": "text",
    "mission.second.image": "image",
    "team.text": "text",
  });
});

it("projects every photo of the contacts page from its own place", () => {
  expect(shape(contactsPageQuery, "contactsPage")).toEqual({
    "hero.title": "text",
    "hero.text": "text",
    "hero.image": "image",
    "gallery.first": "image",
    "gallery.second": "image",
    "gallery.third": "image",
  });
});

it("projects every offer of the corporate page from its own place", () => {
  const offer = (name: string) => ({
    [`offers.${name}.title`]: "text",
    [`offers.${name}.image`]: "image",
    [`offers.${name}.imageMobile`]: "image",
  });
  expect(shape(corporatePageQuery, "corporatePage")).toEqual({
    "hero.title": "text",
    "hero.text": "text",
    "hero.image": "image",
    "offers.title": "text",
    ...offer("first"),
    ...offer("second"),
    ...offer("third"),
    ...offer("fourth"),
  });
});

it("projects every field of the STEP page from its own place", () => {
  expect(shape(stepPageQuery, "stepPage")).toEqual({
    "cta.title": "text",
    "newHorizons.title": "text",
    "newHorizons.text": "text",
    "newHorizons.image": "image",
  });
});
