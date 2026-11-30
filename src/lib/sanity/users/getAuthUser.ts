import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import type { AuthUser } from "@/lib/auth/session";
import { passwordFingerprint, verifySessionToken } from "@/lib/auth/session";

import { getAgencyById, getAgentById } from "./repository";

export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();

  const token = cookieStore.get("auth_token")?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  if (session.role === "agent") {
    const user = await getAgentById(session.sub);
    if (
      !user ||
      user.isApproved !== true ||
      !user.password?.hash ||
      passwordFingerprint(user.password.hash) !== session.pwv
    )
      return null;
    return { sub: user._id, role: "agent", crmId: user.crmId, email: user.email, rm: session.rm };
  }
  const user = await getAgencyById(session.sub);
  if (!user || !user.password?.hash || passwordFingerprint(user.password.hash) !== session.pwv)
    return null;
  return { sub: user._id, role: "agency", login: user.login, rm: session.rm };
});
