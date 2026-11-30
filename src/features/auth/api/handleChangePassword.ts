import "server-only";

import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { getAuthUser } from "@/lib/sanity/users/getAuthUser";
import {
  getAgencyById,
  getAgentById,
  updateAgencyUser,
  updateAgentUser,
  type AgencyUser,
  type AgentUser,
} from "@/lib/sanity/users/repository";

import { changePasswordRequestSchema } from "../model/schemas";
import { isAccountRateLimited, LOGIN_RATE_LIMIT_MESSAGE } from "./accountRateLimit";
import { createAuthResponse } from "./createAuthResponse";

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

  const parsed = changePasswordRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "MISSING_PASSWORD" }, { status: 400 });
  }
  const { password, currentPassword } = parsed.data;
  const current =
    user.role === "agency" ? await getAgencyById(user.sub) : await getAgentById(user.sub);
  if (!current) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const identity =
    user.role === "agency" ? (current as AgencyUser).login : (current as AgentUser).email;
  if (await isAccountRateLimited(req, identity)) {
    return NextResponse.json({ error: LOGIN_RATE_LIMIT_MESSAGE }, { status: 429 });
  }
  if (!current.password?.hash || !(await bcrypt.compare(currentPassword, current.password.hash))) {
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
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return createAuthResponse(
    { ...current, password: nextPassword.password },
    user.role,
    user.rm === true,
    {
      success: true,
    },
  );
}
