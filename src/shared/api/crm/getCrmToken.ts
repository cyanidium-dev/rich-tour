import "server-only";

import { z } from "zod";

import crmInstance from "./crmInstance";
import { logCrmFailure } from "./failures";

// A response without a non-empty token takes the existing "token not received" path.
const tokenResponseSchema = z.object({ dataArray: z.object({ token: z.string().min(1) }) });

let cachedToken: { value: string; expiresAt: number } | null = null;
let pendingToken: Promise<string> | null = null;

export function invalidateCrmToken(rejectedToken: string) {
  if (cachedToken?.value === rejectedToken) cachedToken = null;
}

export async function getCrmToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }

  if (pendingToken) return pendingToken;

  const startedAt = Date.now();
  pendingToken = crmInstance
    .post<unknown>("token/get/", {
      login: process.env.CRM_LOGIN,
      restapipassword: process.env.CRM_REST_API_PASSWORD,
    })
    .then(({ data }) => {
      const parsed = tokenResponseSchema.safeParse(data);
      if (!parsed.success) {
        throw new Error("CRM token not received", {
          cause: { endpoint: "token/get/", response: data },
        });
      }

      const token = parsed.data.dataArray.token;
      cachedToken = {
        value: token,
        expiresAt: Date.now() + 50 * 60 * 1000,
      };
      return token;
    })
    .catch((error: unknown) => {
      logCrmFailure(error, "token/get/", startedAt, 1, false);
      throw error;
    })
    .finally(() => {
      pendingToken = null;
    });

  return pendingToken;
}
