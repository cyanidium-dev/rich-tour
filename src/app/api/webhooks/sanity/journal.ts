import { SIGNATURE_HEADER_NAME } from "@sanity/webhook";

import type { JournalCode, JournalEvent, WebhookStage } from "@/entities/error-journal";
import {
  journalErrorDetails,
  recordJournalEvent,
  redactJournalValues,
} from "@/entities/error-journal/server";

type Source = JournalEvent<"webhook">["details"]["source"];

function safeHeader(request: Request, name: string) {
  try {
    const value = request.headers.get(name);
    return typeof value === "string" ? value : undefined;
  } catch {
    return undefined;
  }
}

export function recordWebhookFailure(
  request: Request,
  source: Source,
  code: JournalCode<"webhook">,
  stage: WebhookStage,
  data: { error?: unknown; documentType?: string | undefined; secret?: string } = {},
) {
  const secrets = [safeHeader(request, SIGNATURE_HEADER_NAME), data.secret].filter(
    (value): value is string => Boolean(value),
  );
  const dataset = safeHeader(request, "sanity-dataset");
  const projectId = safeHeader(request, "sanity-project-id");
  recordJournalEvent({
    category: "webhook",
    code,
    details: {
      source,
      stage,
      ...(dataset !== undefined
        ? { dataset: redactJournalValues(dataset, secrets).slice(0, 100) }
        : {}),
      ...(projectId !== undefined
        ? { projectId: redactJournalValues(projectId, secrets).slice(0, 100) }
        : {}),
      ...(data.documentType !== undefined
        ? { documentType: redactJournalValues(data.documentType, secrets) }
        : {}),
      get error() {
        return data.error === undefined ? undefined : journalErrorDetails(data.error, secrets);
      },
    },
  });
}
