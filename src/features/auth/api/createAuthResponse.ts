import "server-only";

import { NextResponse } from "next/server";

import { createSessionToken } from "@/entities/session/token";
import type { AgencyUser, AgentUser } from "@/entities/user/server";

export type AuthAccount = { role: "agent"; user: AgentUser } | { role: "agency"; user: AgencyUser };

export async function createAuthResponse(
  account: AuthAccount,
  rememberMe: boolean,
  body?: Record<string, unknown>,
) {
  const { role } = account;
  const payload =
    account.role === "agent"
      ? {
          sub: account.user._id,
          role: account.role,
          email: account.user.email,
          crmId: account.user.crmId,
        }
      : { sub: account.user._id, role: account.role, login: account.user.login };
  const token = await createSessionToken(payload, account.user.password.hash, rememberMe);
  const response = NextResponse.json(body ?? { role });
  response.cookies.set("auth_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 7 } : {}),
  });
  return response;
}
