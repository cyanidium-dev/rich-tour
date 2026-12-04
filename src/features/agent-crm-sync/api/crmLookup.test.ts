import { isAxiosError } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { findAgentCrmId, findAgentCrmIdByEmail } from "./findAgentCrmIdByEmail";

const { read } = vi.hoisted(() => ({
  read: vi.fn<(endpoint: string, payload: unknown) => Promise<unknown>>(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/crm-server", () => ({
  crmRead: read,
  // The same fixtures can exercise the original transport boundary on 80cab6d.
  crmInstance: {
    post: async (endpoint: string, payload: unknown) => ({ data: await read(endpoint, payload) }),
  },
  getCrmToken: async () => "fixture-token",
}));
beforeEach(() => {
  read.mockReset();
});

it.each([
  {},
  { dataArray: null },
  { dataArray: "not-array" },
  { dataArray: [{}] },
  { dataArray: [{ id: null }] },
])("retains an empty email lookup for %j", async (data) => {
  read.mockResolvedValue(data);
  expect(await findAgentCrmIdByEmail("fixture@example.invalid")).toBeNull();
  expect(read).toHaveBeenCalledTimes(1);
});
it("keeps ids from arrays, drops contacts without ids, and treats any deletion row as deleted", async () => {
  read
    .mockResolvedValueOnce({ dataArray: [{}, { id: null }, { id: 1 }, { id: 2 }] })
    .mockResolvedValueOnce({ dataArray: [] })
    .mockResolvedValueOnce({ dataArray: [{}] });
  expect(await findAgentCrmIdByEmail("fixture@example.invalid")).toBe("1");
  expect(read).toHaveBeenCalledTimes(3);
});
it.each([
  {},
  { dataArray: null },
  { dataArray: "not-array" },
  { dataArray: [{}] },
  { dataArray: [{ id: null }] },
])("falls back to email when external id lookup has no id in %j", async (data) => {
  read
    .mockResolvedValueOnce(data)
    .mockResolvedValueOnce({ dataArray: [{ id: 7 }] })
    .mockResolvedValueOnce({});
  expect(await findAgentCrmId({ externalId: "fixture-id", email: "fixture@example.invalid" })).toBe(
    "7",
  );
});
it("returns an external id match without an email request", async () => {
  read.mockResolvedValueOnce({ dataArray: [{ id: 9 }] });
  expect(await findAgentCrmId({ externalId: "fixture-id", email: "fixture@example.invalid" })).toBe(
    "9",
  );
  expect(read).toHaveBeenCalledTimes(1);
});
it("checks deleted contacts one at a time and keeps the active result", async () => {
  let active = 0;
  let peak = 0;
  read.mockImplementation(async (_endpoint, payload) => {
    const filter = (payload as { filter: { deleted?: string; id?: number } }).filter;
    if (!filter.deleted) return { dataArray: [{ id: 1 }, { id: 2 }] };
    active++;
    peak = Math.max(peak, active);
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
    active--;
    return { dataArray: filter.id === 2 ? [{}] : [] };
  });
  expect(await findAgentCrmIdByEmail("fixture@example.invalid")).toBe("1");
  expect(peak).toBe(1);
});

describe("run 2 malformed contact parity", () => {
  const email = "fixture@example.invalid";
  const phone = "+38 000 000 00 07";
  const malformedPhones = ["fixture-phone-value", {}, 17, false];

  async function expectLookupTypeError(lookup: Promise<string | null>) {
    const error: unknown = await lookup.catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(TypeError);
    expect(isAxiosError(error)).toBe(false);
  }

  it.each([null, undefined])("rejects a nullish row %j before deletion checks", async (row) => {
    read
      .mockResolvedValueOnce({ dataArray: [{ id: 7 }, row] })
      .mockResolvedValue({ dataArray: [] });
    await expectLookupTypeError(findAgentCrmIdByEmail(email));
    expect(read).toHaveBeenCalledTimes(1);
  });

  it.each(malformedPhones)(
    "rejects active contact phones %j when matching a phone",
    async (phones) => {
      read
        .mockResolvedValueOnce({ dataArray: [{ id: 7, phones }] })
        .mockResolvedValue({ dataArray: [] });
      await expectLookupTypeError(findAgentCrmIdByEmail(email, phone));
      expect(read).toHaveBeenCalledTimes(2);
    },
  );

  it.each(malformedPhones)("keeps contact phones %j when no phone was supplied", async (phones) => {
    read
      .mockResolvedValueOnce({ dataArray: [{ id: 7, phones }] })
      .mockResolvedValue({ dataArray: [] });
    await expect(findAgentCrmIdByEmail(email)).resolves.toBe("7");
    expect(read).toHaveBeenCalledTimes(2);
  });

  it.each(["", "no digits"])(
    "does not inspect phones when normalized input %j is empty",
    async (input) => {
      read
        .mockResolvedValueOnce({ dataArray: [{ id: 7, phones: "fixture-phone-value" }] })
        .mockResolvedValue({ dataArray: [] });
      await expect(findAgentCrmIdByEmail(email, input)).resolves.toBe("7");
      expect(read).toHaveBeenCalledTimes(2);
    },
  );

  it.each(malformedPhones)(
    "checks deletion before considering malformed phones %j",
    async (phones) => {
      read
        .mockResolvedValueOnce({ dataArray: [{ id: 7, phones }] })
        .mockResolvedValue({ dataArray: [{}] });
      await expect(findAgentCrmIdByEmail(email, phone)).resolves.toBeNull();
      expect(read).toHaveBeenCalledTimes(2);
      expect(read).toHaveBeenLastCalledWith("contact/get/", {
        limit: 1,
        filter: { deleted: "1", id: 7 },
      });
    },
  );

  it.each([5, "fixture-row", true])("discards primitive row %j without throwing", async (row) => {
    read.mockResolvedValue({ dataArray: [row] });
    await expect(findAgentCrmIdByEmail(email, phone)).resolves.toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, null, []])("accepts absent, null or array phones %j", async (phones) => {
    read
      .mockResolvedValueOnce({ dataArray: [{ id: 7, phones }] })
      .mockResolvedValue({ dataArray: [] });
    await expect(findAgentCrmIdByEmail(email, phone)).resolves.toBe("7");
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("falls back to email for a null first external id row", async () => {
    read
      .mockResolvedValueOnce({ dataArray: [null] })
      .mockResolvedValueOnce({ dataArray: [{ id: 7 }] })
      .mockResolvedValue({ dataArray: [] });
    await expect(findAgentCrmId({ externalId: "fixture-id", email })).resolves.toBe("7");
    expect(read).toHaveBeenCalledTimes(3);
    expect(read).toHaveBeenNthCalledWith(2, "contact/get/", {
      fields: ["id", "phones", "emails"],
      limit: 50,
      filter: { emails: [email] },
    });
  });
});
