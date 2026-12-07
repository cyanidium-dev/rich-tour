import "server-only";

import type { AgencyByIdQueryResult, AgentByIdQueryResult, AgentUserDocument } from "@/shared/api";
import { sanityUsersClient as usersClient } from "@/shared/api/users-server";
import { getUserDisplayFields } from "@/shared/lib";

import type { AgencyUserPayload, AgentUserPayload } from "../model/payload";
import {
  decryptUserPayload,
  encryptUserPayload,
  getUserIdentityLookup,
  normalizeUserIdentity,
} from "./crypto";
import {
  agencyByIdQuery,
  agencyByLoginQuery,
  agentByEmailQuery,
  agentByIdQuery,
  agentsByAgencyQuery,
  userIdentityExistsQuery,
} from "./queries";

type AgentOpenFields = Pick<
  AgentUserPayload,
  "email" | "companyName" | "legalCompanyName" | "phone" | "edrpou" | "city" | "site" | "taxForm"
>;

const agentOpenFieldNames = [
  "email",
  "companyName",
  "legalCompanyName",
  "phone",
  "edrpou",
  "city",
  "site",
  "taxForm",
] as const;

function getAgentOpenFields(payload: AgentUserPayload): Partial<AgentOpenFields> {
  return Object.fromEntries(
    agentOpenFieldNames
      .filter((name) => payload[name] !== undefined)
      .map((name) => [name, payload[name]]),
  );
}

type AgentDocument = NonNullable<AgentByIdQueryResult>;
type AgencyDocument = NonNullable<AgencyByIdQueryResult>;

// Sanity returns null for an empty public field; readers treat null and a missing field alike
// (`isApproved !== true`, `crmSync?.`).
export type AgentUser = AgentUserPayload &
  Pick<AgentDocument, "_id" | "_rev"> & {
    [Key in "isApproved" | "agency" | "crmSync"]?: AgentDocument[Key] | undefined;
  };

export type AgencyUser = AgencyUserPayload & Pick<AgencyDocument, "_id" | "_rev">;

function decryptAgent(document: AgentDocument): AgentUser {
  const decrypted = decryptUserPayload<AgentUserPayload>(
    document._id,
    "agentUser",
    document.encryptedPayload,
  );
  const openFields = Object.fromEntries(
    agentOpenFieldNames
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older Sanity agent documents can omit open profile fields.
      .filter((name) => document[name] !== undefined)
      .map((name) => [name, document[name]]),
  );
  return {
    ...decrypted,
    ...openFields,
    _id: document._id,
    _rev: document._rev,
    isApproved: document.isApproved,
    agency: document.agency,
    crmSync: document.crmSync,
  };
}

function decryptAgency(document: AgencyDocument): AgencyUser {
  return {
    ...decryptUserPayload<AgencyUserPayload>(document._id, "agencyUser", document.encryptedPayload),
    _id: document._id,
    _rev: document._rev,
  };
}

export async function getAgentByEmail(email: string) {
  const document = await usersClient.fetch(agentByEmailQuery, {
    email: normalizeUserIdentity(email),
    identityLookup: getUserIdentityLookup(email),
  });

  return document ? decryptAgent(document) : null;
}

export async function getAgencyByLogin(login: string) {
  const document = await usersClient.fetch(agencyByLoginQuery, {
    identityLookup: getUserIdentityLookup(login),
  });

  return document ? decryptAgency(document) : null;
}

export async function getAgentById(id: string) {
  const document = await usersClient.fetch(agentByIdQuery, { id });

  return document ? decryptAgent(document) : null;
}

export async function getAgencyById(id: string) {
  const document = await usersClient.fetch(agencyByIdQuery, { id });

  return document ? decryptAgency(document) : null;
}

export async function identityExists(
  type: "agentUser" | "agencyUser",
  identity: string,
  excludingId?: string,
) {
  return Boolean(
    await usersClient.fetch(userIdentityExistsQuery, {
      type,
      identity: normalizeUserIdentity(identity),
      identityLookup: getUserIdentityLookup(identity),
      excludingId: excludingId ?? null,
    }),
  );
}

export async function createAgentUser(
  id: string,
  payload: AgentUserPayload,
  publicFields?: Pick<AgentUserDocument, "isApproved" | "agency" | "crmSync">,
) {
  const normalizedPayload = {
    ...payload,
    email: normalizeUserIdentity(payload.email),
  };

  return usersClient.create({
    _id: id,
    _type: "agentUser",
    identityLookup: getUserIdentityLookup(normalizedPayload.email),
    encryptedPayload: encryptUserPayload(id, "agentUser", normalizedPayload),
    ...getAgentOpenFields(normalizedPayload),
    ...getUserDisplayFields("agentUser", normalizedPayload),
    isApproved: publicFields?.isApproved ?? false,
    agency: publicFields?.agency,
    crmLinked: Boolean(normalizedPayload.crmId),
    crmSync: publicFields?.crmSync,
  });
}

async function updatePayload<T extends object>(
  id: string,
  type: "agentUser" | "agencyUser",
  identity: string,
  revision: string,
  payload: T,
  extraFields?: Record<string, unknown>,
) {
  return usersClient
    .patch(id)
    .ifRevisionId(revision)
    .set({
      identityLookup: getUserIdentityLookup(identity),
      encryptedPayload: encryptUserPayload(id, type, payload),
      ...extraFields,
      ...getUserDisplayFields(type, payload),
    })
    .commit();
}

export async function updateAgentUser(
  id: string,
  update: (current: AgentUserPayload) => AgentUserPayload,
) {
  const current = await getAgentById(id);
  if (!current) return null;

  const {
    _id: _ignoredId,
    _rev,
    isApproved: _ignoredApproval,
    agency: _ignoredAgency,
    crmSync: _ignoredSync,
    ...currentPayload
  } = current;
  const next = update(currentPayload);
  const normalized = { ...next, email: normalizeUserIdentity(next.email) };

  await updatePayload(id, "agentUser", normalized.email, _rev, normalized, {
    ...getAgentOpenFields(normalized),
    crmLinked: Boolean(normalized.crmId),
  });
  return normalized;
}

export async function updateAgencyUser(
  id: string,
  update: (current: AgencyUserPayload) => AgencyUserPayload,
) {
  const current = await getAgencyById(id);
  if (!current) return null;

  const { _id: _ignoredId, _rev, ...currentPayload } = current;
  const next = update(currentPayload);
  const normalized = { ...next, login: normalizeUserIdentity(next.login) };

  await updatePayload(id, "agencyUser", normalized.login, _rev, normalized);
  return normalized;
}

export async function getAgentsByAgency(agencyId: string) {
  const documents = await usersClient.fetch(agentsByAgencyQuery, {
    agencyId,
  });

  return documents.map(decryptAgent);
}
