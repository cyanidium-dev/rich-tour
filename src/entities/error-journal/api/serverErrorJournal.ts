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

const contexts = new WeakMap<
  Request,
  { values: readonly string[]; identity: string | undefined }
>();

export function protectJournalSecrets(
  request: Request,
  values: readonly string[],
  identity?: string,
) {
  contexts.set(request, { values, identity });
}

export function withServerErrorJournal<T>(
  category: ServerErrorCategory,
  handler: (request: Request) => Promise<T>,
) {
  return async (request: Request) => {
    try {
      return await handler(request);
    } catch (error) {
      const context = contexts.get(request);
      const event = events[category]({
        error: journalErrorDetails(error, context?.values),
        request: requestContext(request, context?.values),
      });
      recordJournalEvent({
        ...event,
        ...(context?.identity ? { emailIdentities: [context.identity] } : {}),
      });
      // Next logs what it receives, and the original may carry the typed values (a request URL in
      // a Sanity error, for example). Its details stay in the encrypted journal entry.
      throw new Error(event.code);
    } finally {
      contexts.delete(request);
    }
  };
}
