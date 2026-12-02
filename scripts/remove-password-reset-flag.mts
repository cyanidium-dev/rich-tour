import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@sanity/client";

import {
  applyResetFlagRemoval,
  prepareResetFlagRemoval,
  resetFlagConfirmation,
  summarizeResetFlagRemoval,
} from "./lib/password-reset-flag.mts";
import { decryptPayload, encryptPayload } from "./lib/user-crypto.mts";
import type { UserDocument } from "./lib/user-types.mts";
import { readEnvelope, readUserDocuments } from "./user-documents.mts";

async function main() {
  const confirmed = resetFlagConfirmation(process.argv.slice(2));
  const projectId = process.env.SANITY_PROJECT_ID;
  const token = process.env.SANITY_API_TOKEN;
  const dataset = process.env.SANITY_USERS_DATASET || "users-production";
  if (!projectId || !token || dataset !== "users-production")
    throw new Error("Invalid user dataset configuration");
  const client = createClient({
    projectId,
    dataset,
    token,
    apiVersion: process.env.SANITY_API_VERSION || "2025-04-26",
    useCdn: false,
    perspective: "raw",
  });
  const read = async () =>
    readUserDocuments(await client.fetch<unknown>('*[_type in ["agentUser", "agencyUser"]]'));
  const prepare = (documents: UserDocument[]) =>
    prepareResetFlagRemoval(documents, (document) =>
      decryptPayload(document._id, document._type, readEnvelope(document.encryptedPayload)),
    );
  const plan = prepare(await read());
  console.log(
    JSON.stringify(
      { mode: confirmed === undefined ? "plan" : "apply", ...summarizeResetFlagRemoval(plan) },
      null,
      2,
    ),
  );
  if (confirmed === undefined) return;

  await applyResetFlagRemoval(
    plan,
    confirmed,
    async (documents) => {
      const directory = "C:\\Projects\\Rich tour\\backups\\stage-3";
      const file = path.join(
        directory,
        `password-reset-flag-${new Date().toISOString().replace(/[:.]/g, "-")}.ndjson`,
      );
      const content =
        documents.map((document) => JSON.stringify(document)).join("\n") +
        (documents.length ? "\n" : "");
      await mkdir(directory, { recursive: true });
      await writeFile(file, content, { flag: "wx" });
      console.log(
        JSON.stringify({
          backup: file,
          count: documents.length,
          sha256: createHash("sha256").update(content).digest("hex"),
        }),
      );
    },
    async ({ document, payload }) => {
      // applyResetFlagRemoval has already rejected a plan with a missing revision.
      const revision = document._rev;
      if (!revision) throw new Error("Document revision is required");
      await client
        .patch(document._id)
        .ifRevisionId(revision)
        .set({ encryptedPayload: encryptPayload(document._id, document._type, payload) })
        .commit();
    },
  );
  const remaining = prepare(await read());
  if (remaining.length) throw new Error("Legacy flags remain after removal");
  console.log("Verified: all user payloads are readable and no legacy reset flags remain.");
}

main().catch(() => {
  console.error(
    "Password reset flag operation failed; no user data is included in this diagnostic. Check configuration, connectivity, confirmation count and revisions.",
  );
  process.exitCode = 1;
});
