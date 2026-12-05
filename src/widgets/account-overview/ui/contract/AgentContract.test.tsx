import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import AgentContract from "./AgentContract";

const settings = vi.hoisted(() => ({
  value: null as null | {
    agentContract: { asset: { url: string } | null } | null;
    touristContract: { asset: { url: string } | null } | null;
    telegram: string | null;
  },
}));
const contacts = vi.hoisted(() => ({ email: null as string | null, error: null as Error | null }));
vi.mock("@/entities/site-content/server", () => ({
  getSiteSettings: async () => settings.value,
  getSiteContacts: async () => {
    if (contacts.error) throw contacts.error;
    return contacts.email === null
      ? null
      : {
          address: "Вигадана адреса",
          map: null,
          phone_1: "+380000000000",
          phone_2: null,
          phone_3: null,
          email: contacts.email,
          working: "Пн-Пт",
          weekend: null,
          instagram: null,
          facebook: null,
        };
  },
}));

async function links() {
  const html = renderToStaticMarkup(await AgentContract());
  return [...html.matchAll(/<a\b([^>]*)>/g)].map(([, attributes]) => {
    return /href="([^"]*)"/.exec(attributes ?? "")?.[1] ?? null;
  });
}

it("omits links whose Sanity value is null, as when the value is missing", async () => {
  settings.value = { agentContract: null, touristContract: { asset: null }, telegram: null };
  const withNull = await links();
  settings.value = null;
  const missing = await links();
  expect(withNull).toEqual([null, null, null]);
  expect(withNull).toEqual(missing);
});

it("keeps the contract and Telegram links", async () => {
  settings.value = {
    agentContract: { asset: { url: "/agent.pdf" } },
    touristContract: { asset: { url: "/tourist.pdf" } },
    telegram: "https://t.me/example",
  };
  expect(await links()).toEqual(["/agent.pdf", "/tourist.pdf", "https://t.me/example"]);
});

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replaceAll("&quot;", '"')
    .replace(/\s+/g, " ");

it("links the contract request to the company email from site settings", async () => {
  settings.value = null;
  contacts.email = " office@example.invalid ";
  const html = renderToStaticMarkup(await AgentContract());
  expect(html).toMatch(
    /<a href="mailto:office@example\.invalid" class="text-hyperlink underline hover:text-hyperlink-hover">office@example\.invalid<\/a>/,
  );
  expect(text(html)).toContain(
    '(для підписання договору через "Вчасно" напишіть запит на пошту office@example.invalid для присвоєння номеру договору)',
  );
  // The only email in the block is the one from site settings.
  expect(html.match(/mailto:[^"]*/g)).toEqual(["mailto:office@example.invalid"]);
  expect(html.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g)).toEqual([
    "office@example.invalid",
    "office@example.invalid",
  ]);
});

it.each([null, "", "   "])(
  "sends agents to a Rich Tour manager without a company email (%j)",
  async (email) => {
    settings.value = null;
    contacts.email = email;
    const html = renderToStaticMarkup(await AgentContract());
    expect(html).not.toContain("mailto:");
    expect(text(html)).toContain(
      '(для підписання договору через "Вчасно" зверніться до менеджера Rich Tour для присвоєння номеру договору)',
    );
  },
);

it("keeps the contract links and points to a manager when contacts cannot be loaded", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  settings.value = {
    agentContract: { asset: { url: "/agent.pdf" } },
    touristContract: { asset: { url: "/tourist.pdf" } },
    telegram: "https://t.me/example",
  };
  contacts.email = "office@example.invalid";
  contacts.error = new Error("Sanity unavailable");
  const html = renderToStaticMarkup(await AgentContract());
  const hrefs = await links();
  contacts.error = null;
  expect(text(html)).toContain(
    '(для підписання договору через "Вчасно" зверніться до менеджера Rich Tour для присвоєння номеру договору)',
  );
  expect(hrefs).toEqual(["/agent.pdf", "/tourist.pdf", "https://t.me/example"]);
  expect(log.mock.calls[0]?.[0]).toBe("Contract email could not be loaded:");
  log.mockRestore();
});
