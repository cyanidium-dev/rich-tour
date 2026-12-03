import { beforeEach, expect, it, vi } from "vitest";

import { sanityUsersClient } from "@/shared/api/users-server";

import { decryptUserPayload } from "./crypto";
import { agencyByLoginQuery, agentsByAgencyQuery, userIdentityExistsQuery } from "./queries";
import {
  createAgentUser,
  getAgencyByLogin,
  getAgentByEmail,
  getAgentsByAgency,
  identityExists,
  updateAgencyUser,
  updateAgentUser,
} from "./repository";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/users-server", () => ({
  sanityUsersClient: { create: vi.fn(), fetch: vi.fn(), patch: vi.fn() },
}));
vi.mock("./crypto", () => ({
  decryptUserPayload: vi.fn(),
  encryptUserPayload: vi.fn(() => ({
    _type: "encryptedUserPayload",
    version: 1,
    iv: "iv",
    ciphertext: "ciphertext",
    tag: "tag",
  })),
  getUserIdentityLookup: vi.fn(() => "lookup"),
  normalizeUserIdentity: (value: string) => value.trim().toLowerCase(),
}));

const agentPayload = {
  email: "Agent@Example.COM",
  companyName: "Old Company",
  legalCompanyName: "Old Legal Company",
  phone: "123",
  edrpou: "12345678",
  city: "Kyiv",
  taxForm: "fop" as const,
  password: { plain: "secret", hash: "hash" },
};
const agencyPayload = {
  legalAgencyName: "Old Legal Agency",
  marketingAgencyName: "Old Brand",
  login: "Old.Login",
  agencyEmail: "agency@example.com",
  agencyPhone: "123",
  mainOfficeEmail: "office@example.com",
  password: { plain: "secret", hash: "hash" },
};

beforeEach(() => vi.resetAllMocks());

it("writes open agent profile fields on creation", async () => {
  vi.mocked(sanityUsersClient.create).mockResolvedValue({} as never);
  await createAgentUser("agent.test", agentPayload);
  expect(sanityUsersClient.create).toHaveBeenCalledWith(
    expect.objectContaining({
      email: "agent@example.com",
      companyName: "Old Company",
      displayName: "Old Company",
      displayIdentity: "agent@example.com",
    }),
  );
  expect(vi.mocked(sanityUsersClient.create).mock.calls[0]![0]).not.toHaveProperty("site");
});

it.each([
  {
    type: "agentUser" as const,
    payload: agentPayload,
    update: () =>
      updateAgentUser("agent.test", (current) => ({
        ...current,
        companyName: "New Company",
        email: "NEW@EXAMPLE.COM",
      })),
    expected: {
      email: "new@example.com",
      companyName: "New Company",
      displayName: "New Company",
      displayIdentity: "new@example.com",
    },
  },
  {
    type: "agencyUser" as const,
    payload: agencyPayload,
    update: () =>
      updateAgencyUser("agency.test", (current) => ({
        ...current,
        marketingAgencyName: "New Brand",
        login: "New.Login",
      })),
    expected: { displayName: "New Brand", displayIdentity: "new.login" },
  },
])(
  "updates $type labels with the encrypted profile",
  async ({ type, payload, update, expected }) => {
    vi.mocked(sanityUsersClient.fetch).mockResolvedValue({
      _id: `${type === "agentUser" ? "agent" : "agency"}.test`,
      _rev: "revision-1",
      encryptedPayload: {},
    } as never);
    vi.mocked(decryptUserPayload).mockReturnValue(payload);
    const commit = vi.fn().mockResolvedValue({});
    const set = vi.fn().mockReturnValue({ commit });
    const ifRevisionId = vi.fn().mockReturnValue({ set });
    vi.mocked(sanityUsersClient.patch).mockReturnValue({ ifRevisionId } as never);

    await update();

    expect(ifRevisionId).toHaveBeenCalledWith("revision-1");
    expect(set).toHaveBeenCalledWith(expect.objectContaining(expected));
  },
);

it("uses Studio edits to open agent fields instead of stale encrypted values", async () => {
  vi.mocked(sanityUsersClient.fetch).mockResolvedValue({
    _id: "agent.test",
    _rev: "revision-2",
    encryptedPayload: {},
    email: "edited@example.com",
    companyName: "Edited Company",
    site: null,
  } as never);
  vi.mocked(decryptUserPayload).mockReturnValue(agentPayload);

  const result = await getAgentByEmail("EDITED@example.com");

  expect(result).toMatchObject({
    email: "edited@example.com",
    companyName: "Edited Company",
    site: null,
    password: agentPayload.password,
  });
  expect(sanityUsersClient.fetch).toHaveBeenCalledWith(
    expect.stringContaining("!defined(email) && identityLookup"),
    { email: "edited@example.com", identityLookup: "lookup" },
  );
});

it("reads an agency by its identity lookup and preserves the decrypted profile", async () => {
  vi.mocked(sanityUsersClient.fetch).mockResolvedValue({
    _id: "agency.fixture",
    _rev: "revision-fixture",
    encryptedPayload: {},
  } as never);
  vi.mocked(decryptUserPayload).mockReturnValue(agencyPayload);

  expect(await getAgencyByLogin(" Agency.Login ")).toEqual({
    ...agencyPayload,
    _id: "agency.fixture",
    _rev: "revision-fixture",
  });
  expect(sanityUsersClient.fetch).toHaveBeenCalledWith(agencyByLoginQuery, {
    identityLookup: "lookup",
  });
});

it.each([
  { excludingId: undefined, found: null, expected: false },
  { excludingId: "agency.other", found: "agency.fixture", expected: true },
])("preserves identity existence and exclusion for $excludingId", async (testCase) => {
  vi.mocked(sanityUsersClient.fetch).mockResolvedValue(testCase.found as never);

  expect(await identityExists("agencyUser", " Agency.Login ", testCase.excludingId)).toBe(
    testCase.expected,
  );
  expect(sanityUsersClient.fetch).toHaveBeenCalledWith(userIdentityExistsQuery, {
    type: "agencyUser",
    identity: "agency.login",
    identityLookup: "lookup",
    excludingId: testCase.excludingId ?? null,
  });
});

it("reads agency agents and preserves open profile fields when decrypting the list", async () => {
  vi.mocked(sanityUsersClient.fetch).mockResolvedValue([
    {
      _id: "agent.fixture",
      _rev: "revision-fixture",
      encryptedPayload: {},
      email: "studio@example.invalid",
    },
  ] as never);
  vi.mocked(decryptUserPayload).mockReturnValue(agentPayload);

  expect(await getAgentsByAgency("agency.fixture")).toMatchObject([
    { _id: "agent.fixture", _rev: "revision-fixture", email: "studio@example.invalid" },
  ]);
  expect(sanityUsersClient.fetch).toHaveBeenCalledWith(agentsByAgencyQuery, {
    agencyId: "agency.fixture",
  });
});
