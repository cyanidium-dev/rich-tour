import "server-only";

import { AxiosError, isAxiosError } from "axios";

import crmInstance from "./crmInstance";
import { isTokenFailure, logCrmFailure } from "./failures";
import { getCrmToken, invalidateCrmToken } from "./getCrmToken";

async function crmRequest(endpoint: string, payload: unknown, read: boolean): Promise<unknown> {
  let tokenRefreshed = false;
  let readRetried = false;
  let attempt = 0;
  while (true) {
    // Token acquisition logs its own failures; do not log those again as endpoint failures.
    const token = await getCrmToken();
    const startedAt = Date.now();
    attempt++;
    try {
      const response = await crmInstance.post<unknown>(endpoint, payload, {
        headers: { token, "Content-Type": "application/json" },
      });
      if (isTokenFailure(response.data)) {
        // HTTP 200 has no Axios rejection to propagate, so retain its response in an AxiosError.
        throw new AxiosError(
          "CRM token rejected",
          "ERR_BAD_REQUEST",
          response.config,
          undefined,
          response,
        );
      }
      return response.data;
    } catch (error) {
      const axiosError = isAxiosError<unknown>(error) ? error : undefined;
      const status = axiosError?.response?.status;
      const tokenFailure = status === 401 || isTokenFailure(axiosError?.response?.data);
      const refresh = tokenFailure && !tokenRefreshed;
      const retryRead =
        !tokenFailure &&
        read &&
        !readRetried &&
        axiosError !== undefined &&
        (status === undefined || (status >= 500 && status < 600));
      logCrmFailure(error, endpoint, startedAt, attempt, refresh || retryRead, tokenFailure);
      if (refresh) {
        tokenRefreshed = true;
        invalidateCrmToken(token);
      } else if (retryRead) {
        readRetried = true;
        await new Promise<void>((resolve) => setTimeout(resolve, 1000));
      } else {
        throw error;
      }
    }
  }
}

export const crmRead = (endpoint: string, payload: unknown): Promise<unknown> =>
  crmRequest(endpoint, payload, true);
export const crmWrite = (endpoint: string, payload: unknown): Promise<unknown> =>
  crmRequest(endpoint, payload, false);
