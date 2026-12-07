import "server-only";

import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import type { JournalCode } from "@/entities/error-journal";
import {
  protectJournalSecrets,
  recordJournalEvent,
  requestContext,
} from "@/entities/error-journal/server";
import { getAuthUser } from "@/entities/session/server";
import {
  getAgencyById,
  getAgentById,
  updateAgencyUser,
  updateAgentUser,
} from "@/entities/user/server";

import { changePasswordRequestSchema } from "../model/schemas";
import { isAccountRateLimited, LOGIN_RATE_LIMIT_MESSAGE } from "./accountRateLimit";
import { formSecrets, invalidFields, journalIdentity, journalValue } from "./authJournal";
import { createAuthResponse, type AuthAccount } from "./createAuthResponse";

export async function handleChangePassword(req: Request) {
  const user = await getAuthUser();

  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const secrets = formSecrets(body, ["currentPassword", "password"]);
  const { role } = user;
  const userId = journalValue(user.sub, secrets);
  let eventIdentity = journalIdentity(user.role === "agency" ? user.login : user.email, secrets);
  protectJournalSecrets(req, secrets, eventIdentity);
  function record(code: JournalCode<"password">, fields?: string[]) {
    recordJournalEvent({
      category: "password",
      code,
      ...(eventIdentity ? { emailIdentities: [eventIdentity] } : {}),
      details: {
        ...(eventIdentity ? { identity: eventIdentity } : {}),
        role,
        ...(userId ? { userId } : {}),
        ...(fields ? { fields } : {}),
        request: requestContext(req, secrets),
      },
    });
  }

  const parsed = changePasswordRequestSchema.safeParse(body);
  if (!parsed.success) {
    record(
      "PASSWORD_INVALID_NEW",
      invalidFields(parsed.error.issues, changePasswordRequestSchema.shape),
    );
    return NextResponse.json({ error: "MISSING_PASSWORD" }, { status: 400 });
  }
  const { password, currentPassword } = parsed.data;
  let account: AuthAccount;
  if (user.role === "agency") {
    const agency = await getAgencyById(user.sub);
    if (!agency) {
      record("PASSWORD_ACCOUNT_NOT_FOUND");
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    account = { role: "agency", user: agency };
  } else {
    const agent = await getAgentById(user.sub);
    if (!agent) {
      record("PASSWORD_ACCOUNT_NOT_FOUND");
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    account = { role: "agent", user: agent };
  }
  const current = account.user;
  const identity = account.role === "agency" ? account.user.login : account.user.email;
  eventIdentity = journalIdentity(identity, secrets);
  protectJournalSecrets(req, secrets, eventIdentity);
  if (await isAccountRateLimited(req, identity)) {
    record("PASSWORD_RATE_LIMITED");
    return NextResponse.json({ error: LOGIN_RATE_LIMIT_MESSAGE }, { status: 429 });
  }
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older decrypted user records may be missing the password pair.
  if (!current.password?.hash || !(await bcrypt.compare(currentPassword, current.password.hash))) {
    record("PASSWORD_WRONG_CURRENT");
    return NextResponse.json({ error: "Невірний поточний пароль" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const nextPassword = {
    password: {
      plain: password,
      hash: passwordHash,
    },
  };
  const updated =
    user.role === "agency"
      ? await updateAgencyUser(user.sub, (current) => ({ ...current, ...nextPassword }))
      : await updateAgentUser(user.sub, (current) => ({ ...current, ...nextPassword }));

  if (!updated) {
    record("PASSWORD_ACCOUNT_NOT_FOUND");
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return createAuthResponse(
    account.role === "agency"
      ? { role: "agency", user: { ...account.user, password: nextPassword.password } }
      : { role: "agent", user: { ...account.user, password: nextPassword.password } },
    user.rm === true,
    {
      success: true,
    },
  );
}
