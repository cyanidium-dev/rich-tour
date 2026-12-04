import "server-only";

import { createHmac } from "node:crypto";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";

export type AuthUser = {
  sub: string;
  role: "agent" | "agency";
  crmId?: (number | string | null) | undefined;
  email?: string;
  login?: string;
  rm?: boolean;
};

type SessionUser = AuthUser & { pwv: string; rm: boolean };

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is required");
  if (value.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  return new TextEncoder().encode(value);
}

export function passwordFingerprint(passwordHash: string) {
  return createHmac("sha256", secret())
    .update(`pwv:${passwordHash}`)
    .digest("base64url")
    .slice(0, 22);
}

export async function createSessionToken(
  user: AuthUser,
  passwordHash: string,
  rememberMe: boolean,
) {
  return new SignJWT({
    ...user,
    pwv: passwordFingerprint(passwordHash),
    rm: rememberMe,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "7d" : "12h")
    .sign(secret());
}

// Narrows the verified payload itself, so the standard JWT fields (iat, exp) stay on it.
function isSessionPayload(payload: JWTPayload): payload is JWTPayload & SessionUser {
  return !(
    typeof payload.sub !== "string" ||
    (payload.role !== "agent" && payload.role !== "agency") ||
    typeof payload.pwv !== "string" ||
    !payload.pwv ||
    typeof payload.rm !== "boolean"
  );
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (!isSessionPayload(payload)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
