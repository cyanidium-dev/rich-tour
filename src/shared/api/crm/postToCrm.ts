import "server-only";

import { isAxiosError } from "axios";

import crmInstance from "./crmInstance";
import { getCrmToken } from "./getCrmToken";

/** Returns the raw CRM response; each caller parses the fields it reads. */
export async function postToCrm(payload: unknown, url: string): Promise<unknown> {
  const token = await getCrmToken();

  try {
    const { data } = await crmInstance.post<unknown>(url, payload, {
      headers: { token },
    });
    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      console.error("CRM request failed", {
        status: error.response?.status,
        endpoint: url,
      });
    } else {
      console.error("Unknown CRM request error", { endpoint: url });
    }
    throw error;
  }
}
