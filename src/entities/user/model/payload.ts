/**
 * Decrypted user payload. It lives inside the encrypted block, so the Sanity schema does not
 * describe it: this is the only hand-written user data type. Scripts import it from here.
 */
export type PasswordValue = {
  plain: string;
  hash: string;
};

export type AgentUserPayload = {
  email: string;
  companyName: string;
  legalCompanyName: string;
  phone: string;
  edrpou: string;
  city: string;
  site?: (string | null) | undefined;
  taxForm: "fop" | "tov" | "other";
  agencyCrmId?: string | null;
  crmId?: string | number | null;
  crmLastErrorMessage?: string | null;
  password: PasswordValue;
};

export type AgencyUserPayload = {
  legalAgencyName: string;
  marketingAgencyName?: string | null;
  login: string;
  agencyEdrpou?: string | null;
  agencyCity?: string | null;
  agencyLegalAddress?: string | null;
  agencyEmail: string;
  agencyPhone: string;
  mainOfficeEmail: string;
  password: PasswordValue;
};

/** A payload of either user type as the operational scripts read it; other fields are kept as is. */
export type StoredUserPayload = Partial<AgentUserPayload> &
  Partial<AgencyUserPayload> & { [key: string]: unknown };
