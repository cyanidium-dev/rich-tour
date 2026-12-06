import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";

import type { JournalEvent } from "@/entities/error-journal";

const spies = vi.hoisted(() => ({
  record: vi.fn<(event: JournalEvent) => void>(),
  delete:
    vi.fn<
      (
        selection: { query: string; params: Record<string, string> },
        options: { returnDocuments: false },
      ) => Promise<unknown>
    >(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/error-journal/api/client", () => ({
  getJournalClient: () => ({ delete: spies.delete }),
}));
vi.mock("@/entities/error-journal/api/record", () => ({ recordJournalEvent: spies.record }));

const secret = "fixture-cleanup-secret";
const now = "2026-12-06T22:30:00.000Z";
const cutoff = "2026-11-06T22:30:00.000Z";
const cutoffDay = "2026-11-07";
const entries = [
  { id: "old", occurredAt: "2026-11-06T22:29:59.999Z" },
  { id: "boundary", occurredAt: cutoff },
  { id: "new", occurredAt: "2026-11-06T22:30:00.001Z" },
];
const days = [
  { id: "old", day: "2026-11-06" },
  { id: "boundary", day: cutoffDay },
  { id: "new", day: "2026-11-08" },
];

async function send(authorization = `Bearer ${secret}`) {
  const { GET } = await import("./route");
  return GET(
    new NextRequest("https://example.invalid/api/cron/journal-cleanup", {
      headers: { authorization },
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(now));
  vi.stubEnv("CRON_SECRET", secret);
});

afterEach(() => {
  expect(JSON.stringify(spies.record.mock.calls)).not.toContain(secret);
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it.each([
  { validConfig: true, header: "Bearer incorrect" },
  { validConfig: true, header: "" },
  { validConfig: false, header: `Bearer ${secret}` },
])(
  "rejects cleanup without the configured bearer secret (configured=$validConfig, header=$header)",
  async ({ validConfig, header }) => {
    if (!validConfig) vi.stubEnv("CRON_SECRET", undefined);
    const response = await send(header);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "UNAUTHORIZED" });
    expect(spies.delete).not.toHaveBeenCalled();
    expect(spies.record).toHaveBeenCalledExactlyOnceWith({
      category: "cron",
      code: "CRON_UNAUTHORIZED",
      details: { job: "journal-cleanup", request: {} },
    });
  },
);

it("keeps the 30-day boundary and deletes only older entries and Kyiv counter days in order", async () => {
  spies.delete.mockImplementation(({ query, params }) => {
    if (query === '*[_type == "errorJournalEntry" && occurredAt < $cutoff]' && params.cutoff) {
      const boundary = params.cutoff;
      return Promise.resolve({
        results: entries.filter(({ occurredAt }) => occurredAt < boundary),
      });
    }
    if (query === '*[_type == "errorJournalDay" && day < $cutoffDay]' && params.cutoffDay) {
      const boundary = params.cutoffDay;
      return Promise.resolve({ results: days.filter(({ day }) => day < boundary) });
    }
    throw new Error("Unexpected cleanup query");
  });
  const response = await send();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ deletedEntries: 1, deletedDays: 1 });
  expect(spies.delete).toHaveBeenCalledTimes(2);
  expect(spies.delete).toHaveBeenNthCalledWith(
    1,
    { query: '*[_type == "errorJournalEntry" && occurredAt < $cutoff]', params: { cutoff } },
    { returnDocuments: false },
  );
  expect(spies.delete).toHaveBeenNthCalledWith(
    2,
    { query: '*[_type == "errorJournalDay" && day < $cutoffDay]', params: { cutoffDay } },
    { returnDocuments: false },
  );
  expect(spies.record).not.toHaveBeenCalled();
  expect((await import("./route")).maxDuration).toBe(60);
});

it.each([1, 2])(
  "reports a failed Sanity deletion at call %i and does not continue after it",
  async (call) => {
    if (call === 2) spies.delete.mockResolvedValueOnce({ results: [] });
    spies.delete.mockRejectedValueOnce(new Error(`Cleanup failed: ${secret}`));
    const response = await send();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "CLEANUP_FAILED" });
    expect(spies.delete).toHaveBeenCalledTimes(call);
    expect(spies.record).toHaveBeenCalledExactlyOnceWith({
      category: "cron",
      code: "CRON_FAILED",
      details: {
        job: "journal-cleanup",
        error: { name: "Error", message: "Cleanup failed: [приховано]" },
      },
    });
  },
);

it("configures both daily cron schedules in vercel.json", () => {
  const config: unknown = JSON.parse(
    readFileSync(new URL("../../../../../vercel.json", import.meta.url), "utf8"),
  );
  const { crons } = z
    .object({ crons: z.array(z.object({ path: z.string(), schedule: z.string() })) })
    .parse(config);
  expect(crons).toEqual([
    { path: "/api/cron/crm-sync", schedule: "0 3 * * *" },
    { path: "/api/cron/journal-cleanup", schedule: "0 2 * * *" },
  ]);
});
