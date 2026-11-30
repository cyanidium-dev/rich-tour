import "server-only";

import { NextResponse } from "next/server";

import { createSessionToken } from "@/entities/session/token";
import type { AgencyUser, AgentUser } from "@/lib/sanity/users/repository";

export async function createAuthResponse(
  user: AgentUser | AgencyUser,
  role: "agent" | "agency",
  rememberMe: boolean,
  body?: Record<string, unknown>,
) {
  const payload =
    role === "agent"
      ? { sub: user._id, role, email: (user as AgentUser).email, crmId: (user as AgentUser).crmId }
      : { sub: user._id, role, login: (user as AgencyUser).login };
  const token = await createSessionToken(payload, user.password.hash, rememberMe);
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
