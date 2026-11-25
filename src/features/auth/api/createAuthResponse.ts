import "server-only";
import { NextResponse } from "next/server";
import { createSessionToken } from "@/lib/auth/session";
import type { AgentUser, AgencyUser } from "@/lib/sanity/users/repository";

export async function createAuthResponse(
  user: AgentUser | AgencyUser,
  rememberMe: boolean,
  body?: Record<string, unknown>,
) {
  const payload =
    "email" in user
      ? { sub: user._id, role: "agent" as const, email: user.email, crmId: user.crmId }
      : { sub: user._id, role: "agency" as const, login: user.login };
  const token = await createSessionToken(payload, user.password.hash, rememberMe);
  const role = payload.role;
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
