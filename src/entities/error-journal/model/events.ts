import type { JournalErrorDetails, JournalRequest } from "./details";

export const journalLimits = { external: 100, process: 50 } as const;
export type JournalGroup = keyof typeof journalLimits;
export type WebhookStage = "beforeSignature" | "afterSignature";

const codeGroups = {
  login: {
    LOGIN_WRONG_PASSWORD: "external",
    LOGIN_UNKNOWN_USER: "external",
    LOGIN_NO_PASSWORD: "external",
    LOGIN_NOT_APPROVED: "external",
    LOGIN_RATE_LIMITED: "external",
    LOGIN_SERVER_ERROR: "process",
  },
  signup: {
    SIGNUP_VALIDATION_FAILED: "external",
    SIGNUP_USER_EXISTS: "external",
    SIGNUP_SERVER_ERROR: "process",
  },
  password: {
    PASSWORD_WRONG_CURRENT: "external",
    PASSWORD_RATE_LIMITED: "external",
    PASSWORD_INVALID_NEW: "external",
    PASSWORD_ACCOUNT_NOT_FOUND: "external",
    PASSWORD_SERVER_ERROR: "process",
  },
  booking: {
    BOOKING_VALIDATION_FAILED: "external",
    BOOKING_DEPARTURE_UNAVAILABLE: "external",
    BOOKING_DEPARTURE_CHECK_FAILED: "process",
    BOOKING_AUTH_FAILED: "process",
    BOOKING_CRM_FAILED: "process",
    BOOKING_SERVER_ERROR: "process",
    BOOKING_CREATED: "process",
  },
  agentSync: { AGENT_SYNC_FAILED: "process", AGENT_SYNC_MANUAL_REVIEW: "process" },
  cron: { CRON_UNAUTHORIZED: "external", CRON_FAILED: "process", CRON_DEFERRED: "process" },
  webhook: {
    WEBHOOK_NOT_CONFIGURED: "process",
    WEBHOOK_BAD_SIGNATURE: "external",
    WEBHOOK_WRONG_DATASET: "process",
    WEBHOOK_INVALID_PAYLOAD: "process",
  },
  callback: { CALLBACK_UNAVAILABLE: "process", CALLBACK_SEND_FAILED: "process" },
} as const satisfies Record<string, Readonly<Record<string, JournalGroup>>>;

export type JournalCategory = keyof typeof codeGroups;
export type JournalCode<Category extends JournalCategory> = keyof (typeof codeGroups)[Category];

type BrowserDetails = { request: JournalRequest; error?: JournalErrorDetails | undefined };
type DetailsByCategory = {
  login: BrowserDetails & {
    identity?: string;
    accountType?: "agent" | "agency";
    userId?: string;
    isApproved?: boolean;
  };
  signup: BrowserDetails & {
    email?: string;
    companyName?: string;
    legalCompanyName?: string;
    phone?: string;
    edrpou?: string;
    city?: string;
    taxForm?: string;
    site?: string;
    fields?: readonly string[];
  };
  password: BrowserDetails & {
    identity?: string;
    role?: "agent" | "agency";
    userId?: string;
    fields?: readonly string[];
  };
  booking: BrowserDetails & {
    form?: object;
    fields?: readonly string[];
    tourId?: string;
    departure?: { crmNumber?: string | number; date?: string };
    agentCrmId?: string | number;
    stage?: string;
    crmOrderId?: string | number;
    crmTravelerIds?: readonly (string | number)[];
  };
  agentSync: {
    agentId: string;
    email?: string;
    attempts: number;
    status: "failed" | "manualReview";
    reason: string;
    error?: JournalErrorDetails | undefined;
  };
  cron: {
    job: "crm-sync" | "journal-cleanup";
    request?: JournalRequest;
    processed?: number;
    deferred?: number;
    agentIds?: readonly string[];
    error?: JournalErrorDetails;
  };
  webhook: {
    source: "agent-sync" | "revalidate";
    stage: WebhookStage;
    dataset?: string;
    projectId?: string;
    documentType?: string;
    error?: JournalErrorDetails | undefined;
  };
  callback: BrowserDetails & {
    name: string;
    phone: string;
    message: string;
    missing?: "recipient" | "RESEND_API_KEY" | "CALLBACK_EMAIL_FROM";
    reason?: "response" | "timeout" | "network";
    status?: number;
    providerError?: string;
    causeCode?: string;
  };
};

export type JournalEvent<Category extends JournalCategory = JournalCategory> = {
  [Name in Category]: {
    category: Name;
    code: JournalCode<Name>;
    emailIdentities?: readonly string[];
    details: DetailsByCategory[Name];
  } & (Name extends "booking" ? { requestId?: string } : { requestId?: never });
}[Category];

function isCategory(value: unknown): value is JournalCategory {
  return typeof value === "string" && Object.hasOwn(codeGroups, value);
}

export function journalCategory(value: unknown): JournalCategory | undefined {
  return isCategory(value) ? value : undefined;
}

export function journalGroup(
  category: JournalCategory,
  code: unknown,
  stage: unknown,
): JournalGroup | undefined {
  const groups: Readonly<Record<string, JournalGroup>> = codeGroups[category];
  if (typeof code !== "string" || !Object.hasOwn(groups, code)) return undefined;
  if (code === "WEBHOOK_INVALID_PAYLOAD" && stage === "beforeSignature") return "external";
  return groups[code];
}
