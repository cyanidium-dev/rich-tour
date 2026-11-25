import "server-only";
import { loginRequestSchema } from "../model/schemas";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getAgencyByLogin, getAgentByEmail } from "@/lib/sanity/users/repository";
import { createAuthResponse } from "./createAuthResponse";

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

  // ───────────── AGENT ─────────────
  const agentUser = await getAgentByEmail(email);

  if (agentUser) {
    if (!agentUser.isApproved) {
      return NextResponse.json(
        {
          error:
            "Ваш статус агента має буди схвалений. Зверніться будь ласка до адміністрації сайту",
        },
        { status: 401 },
      );
    }

    const passwordHash = agentUser.password?.hash;

    if (!passwordHash) {
      return NextResponse.json({ error: "PASSWORD_NOT_SET" }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, passwordHash);

    if (!isValid) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    }

    return createAuthResponse(agentUser, rememberMe);
  }

  // ───────────── AGENCY ─────────────
  const agencyUser = await getAgencyByLogin(email);

  if (agencyUser) {
    const passwordHash = agencyUser.password?.hash;

    if (!passwordHash) {
      return NextResponse.json({ error: "PASSWORD_NOT_SET" }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, passwordHash);

    if (!isValid) {
      return NextResponse.json({ error: "Невірний email або пароль." }, { status: 401 });
    }

    return createAuthResponse(agencyUser, rememberMe);
  }

  return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
}
