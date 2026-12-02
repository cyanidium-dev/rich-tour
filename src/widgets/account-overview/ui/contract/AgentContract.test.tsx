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
vi.mock("@/entities/site-content/server", () => ({ getSiteSettings: async () => settings.value }));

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
