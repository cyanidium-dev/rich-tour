import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { getAgencyById, getAgentById } from "@/entities/user/server";

import type { AuthUser } from "../model/token";
import { passwordFingerprint, verifySessionToken } from "../model/token";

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
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older decrypted user records may be missing the password pair.
      !user.password?.hash ||
      passwordFingerprint(user.password.hash) !== session.pwv
    )
      return null;
    return { sub: user._id, role: "agent", crmId: user.crmId, email: user.email, rm: session.rm };
  }
  const user = await getAgencyById(session.sub);
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older decrypted user records may be missing the password pair.
  if (!user || !user.password?.hash || passwordFingerprint(user.password.hash) !== session.pwv)
    return null;
  return { sub: user._id, role: "agency", login: user.login, rm: session.rm };
});
