import { defineQuery } from "groq";

export const agentsReadyForSyncQuery = defineQuery(`*[
            _type == "agentUser" &&
            isApproved == true &&
            crmLinked != true &&
            coalesce(crmSync.attempts, 0) < $maxAttempts &&
            (
                !defined(crmSync.status) ||
                crmSync.status == "pending" ||
                (crmSync.status == "failed" && crmSync.nextRetryAt <= now()) ||
                (crmSync.status == "processing" && crmSync.lockUntil <= now())
            )
        ] | order(coalesce(crmSync.nextRetryAt, _createdAt) asc)[0...$limit]{ _id }`);
