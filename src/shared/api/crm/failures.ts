import "server-only";

import { isAxiosError } from "axios";
import { z } from "zod";

const tokenFailureSchema = z.object({ errorArray: z.array(z.unknown()) });

export function isTokenFailure(data: unknown): boolean {
  const parsed = tokenFailureSchema.safeParse(data);
  return parsed.success && parsed.data.errorArray.includes("wrong token");
}

export function logCrmFailure(
  error: unknown,
  endpoint: string,
  startedAt: number,
  attempt: number,
  willRetry: boolean,
  tokenFailure = false,
) {
  const axiosError = isAxiosError<unknown>(error) ? error : undefined;
  const status = axiosError?.response?.status;
  const kind = tokenFailure
    ? "token"
    : axiosError?.code === "ECONNABORTED" || axiosError?.code === "ETIMEDOUT"
      ? "timeout"
      : status !== undefined
        ? "http"
        : "network";
  console.error("CRM request failed", {
    endpoint,
    status,
    kind,
    durationMs: Date.now() - startedAt,
    attempt,
    willRetry,
  });
}
