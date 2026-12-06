import "server-only";

import { journalErrorDetails } from "../lib/journalErrorDetails";
import { requestContext } from "../lib/requestContext";
import type { JournalEvent } from "../model/events";
import { recordJournalEvent } from "./record";

type ServerErrorCategory = "login" | "signup" | "password" | "booking";
type ServerError = Pick<JournalEvent<ServerErrorCategory>, "details">["details"];

const events = {
  login: (details: ServerError) => ({ category: "login", code: "LOGIN_SERVER_ERROR", details }),
  signup: (details: ServerError) => ({ category: "signup", code: "SIGNUP_SERVER_ERROR", details }),
  password: (details: ServerError) => ({
    category: "password",
    code: "PASSWORD_SERVER_ERROR",
    details,
  }),
  booking: (details: ServerError) => ({
    category: "booking",
    code: "BOOKING_SERVER_ERROR",
    details,
  }),
} as const satisfies Record<ServerErrorCategory, (details: ServerError) => JournalEvent>;

const secrets = new WeakMap<Request, readonly string[]>();

export function protectJournalSecrets(request: Request, values: readonly string[]) {
  secrets.set(request, values);
}

export function withServerErrorJournal<T>(
  category: ServerErrorCategory,
  handler: (request: Request) => Promise<T>,
) {
  return async (request: Request) => {
    try {
      return await handler(request);
    } catch (error) {
      recordJournalEvent(
        events[category]({
          error: journalErrorDetails(error, secrets.get(request)),
          request: requestContext(request),
        }),
      );
      throw error;
    } finally {
      secrets.delete(request);
    }
  };
}
