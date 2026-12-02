import "server-only";

import { z } from "zod";

import crmInstance from "./crmInstance";

// A response without a non-empty token takes the existing "token not received" path.
const tokenResponseSchema = z.object({ dataArray: z.object({ token: z.string().min(1) }) });

let cachedToken: { value: string; expiresAt: number } | null = null;
let pendingToken: Promise<string> | null = null;

export async function getCrmToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }

  if (pendingToken) return pendingToken;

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
        expiresAt: Date.now() + 10 * 60 * 1000,
      };
      return token;
    })
    .finally(() => {
      pendingToken = null;
    });

  return pendingToken;
}
