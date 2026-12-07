import "server-only";

import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import type { JournalCode, JournalEvent } from "@/entities/error-journal";
import {
  protectJournalSecrets,
  recordJournalEvent,
  requestContext,
} from "@/entities/error-journal/server";
import { getAgencyByLogin, getAgentByEmail } from "@/entities/user/server";

import { loginRequestSchema } from "../model/schemas";
import { isAccountRateLimited, LOGIN_RATE_LIMIT_MESSAGE } from "./accountRateLimit";
import { journalIdentity, journalValue } from "./authJournal";
import { createAuthResponse } from "./createAuthResponse";

const dummyPasswordHash = bcrypt.hashSync("rich-tour-dummy-login-comparison", 10);
const invalidCredentials = () =>
  NextResponse.json({ error: "Невірний email або пароль." }, { status: 401 });

export async function handleLogin(req: Request) {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const parsed = loginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }
  const { email, password, rememberMe = false } = parsed.data;
  const secrets = [password];
  const identity = journalIdentity(email, secrets);
  protectJournalSecrets(req, secrets, identity);
  function journalUserId(userId: string) {
    const value = journalValue(userId, secrets);
    return value ? { userId: value } : {};
  }
  function record(
    code: JournalCode<"login">,
    account?: Omit<JournalEvent<"login">["details"], "request" | "identity">,
  ) {
    recordJournalEvent({
      category: "login",
      code,
      ...(identity ? { emailIdentities: [identity] } : {}),
      details: {
        ...account,
        ...(identity ? { identity } : {}),
        request: requestContext(req, secrets),
      },
    });
  }

  if (await isAccountRateLimited(req, email)) {
    record("LOGIN_RATE_LIMITED");
    return NextResponse.json({ error: LOGIN_RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  // ───────────── AGENT ─────────────
  const agentUser = await getAgentByEmail(email);

  if (agentUser) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older decrypted user records may be missing the password pair.
    const passwordHash = agentUser.password?.hash;
    const account = {
      accountType: "agent" as const,
      ...journalUserId(agentUser._id),
      ...(typeof agentUser.isApproved === "boolean" ? { isApproved: agentUser.isApproved } : {}),
    };

    if (!passwordHash) {
      await bcrypt.compare(password, dummyPasswordHash);
      record("LOGIN_NO_PASSWORD", account);
      return invalidCredentials();
    }

    const isValid = await bcrypt.compare(password, passwordHash);

    if (!isValid) {
      record("LOGIN_WRONG_PASSWORD", account);
      return invalidCredentials();
    }
    if (agentUser.isApproved !== true) {
      record("LOGIN_NOT_APPROVED", account);
      return NextResponse.json(
        { error: "Зверніться будь ласка до Rich tour щоб вони підтвердили ваш статус агента" },
        { status: 403 },
      );
    }

    return createAuthResponse({ role: "agent", user: agentUser }, rememberMe);
  }

  // ───────────── AGENCY ─────────────
  const agencyUser = await getAgencyByLogin(email);

  if (agencyUser) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older decrypted user records may be missing the password pair.
    const passwordHash = agencyUser.password?.hash;
    const account = { accountType: "agency" as const, ...journalUserId(agencyUser._id) };

    if (!passwordHash) {
      await bcrypt.compare(password, dummyPasswordHash);
      record("LOGIN_NO_PASSWORD", account);
      return invalidCredentials();
    }

    const isValid = await bcrypt.compare(password, passwordHash);

    if (!isValid) {
      record("LOGIN_WRONG_PASSWORD", account);
      return invalidCredentials();
    }

    return createAuthResponse({ role: "agency", user: agencyUser }, rememberMe);
  }

  await bcrypt.compare(password, dummyPasswordHash);
  record("LOGIN_UNKNOWN_USER");
  return invalidCredentials();
}
