import "server-only";

import { checkRateLimit } from "@vercel/firewall";

import { getUserIdentityLookup } from "@/lib/sanity/users/crypto";

export const LOGIN_RATE_LIMIT_MESSAGE = "Забагато спроб входу. Спробуйте ще раз через 10 хвилин.";

export async function isAccountRateLimited(request: Request, identity: string) {
  try {
    const result = await checkRateLimit("login-account", {
      request,
      rateLimitKey: getUserIdentityLookup(identity),
      timeout: 1500,
    });
    // The SDK itself logs one diagnostic line for an unconfigured rule.
    return result.rateLimited;
  } catch {
    console.warn("Account rate limit unavailable; continuing.");
    return false;
  }
}
