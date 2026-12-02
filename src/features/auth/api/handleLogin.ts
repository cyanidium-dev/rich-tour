import "server-only";

import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { getAgencyByLogin, getAgentByEmail } from "@/entities/user/server";

import { loginRequestSchema } from "../model/schemas";
import { isAccountRateLimited, LOGIN_RATE_LIMIT_MESSAGE } from "./accountRateLimit";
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

  if (await isAccountRateLimited(req, email)) {
    return NextResponse.json({ error: LOGIN_RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  // ───────────── AGENT ─────────────
  const agentUser = await getAgentByEmail(email);

  if (agentUser) {
    const passwordHash = agentUser.password?.hash;

    if (!passwordHash) {
      await bcrypt.compare(password, dummyPasswordHash);
      return invalidCredentials();
    }

    const isValid = await bcrypt.compare(password, passwordHash);

    if (!isValid) {
      return invalidCredentials();
    }
    if (agentUser.isApproved !== true) {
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
    const passwordHash = agencyUser.password?.hash;

    if (!passwordHash) {
      await bcrypt.compare(password, dummyPasswordHash);
      return invalidCredentials();
    }

    const isValid = await bcrypt.compare(password, passwordHash);

    if (!isValid) {
      return invalidCredentials();
    }

    return createAuthResponse({ role: "agency", user: agencyUser }, rememberMe);
  }

  await bcrypt.compare(password, dummyPasswordHash);
  return invalidCredentials();
}
