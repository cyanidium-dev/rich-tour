import { ScriptError } from "./script-error.mts";
import type { UserDocument, UserPayload } from "./user-types.mts";

export const hasLegacyPasswordResetFlag = (payload: UserPayload) =>
  Object.hasOwn(payload, "passwordResetRequired");

export type ResetFlagRemoval = { document: UserDocument; payload: UserPayload };

export function prepareResetFlagRemoval(
  documents: UserDocument[],
  decrypt: (document: UserDocument) => UserPayload,
): ResetFlagRemoval[] {
  return documents.flatMap((document) => {
    const current = decrypt(document);
    if (!hasLegacyPasswordResetFlag(current)) return [];
    const { passwordResetRequired: _removed, ...payload } = current;
    return [{ document, payload }];
  });
}

export function summarizeResetFlagRemoval(plan: ResetFlagRemoval[]) {
  return {
    total: plan.length,
    agentUser: plan.filter(({ document }) => document._type === "agentUser").length,
    agencyUser: plan.filter(({ document }) => document._type === "agencyUser").length,
    drafts: plan.filter(({ document }) => document._id.startsWith("drafts.")).length,
    ids: plan.map(({ document }) => document._id),
  };
}

export function resetFlagConfirmation(args: string[]): number | undefined {
  if (!args.length) return undefined;
  const [argument] = args;
  const match =
    args.length === 1 && argument !== undefined && /^--confirm-remove-(0|[1-9]\d*)$/.exec(argument);
  if (!match || !Number.isSafeInteger(Number(match[1]))) {
    throw new ScriptError(
      "Use plan mode without arguments or --confirm-remove-N with an exact count",
    );
  }
  return Number(match[1]);
}

export async function applyResetFlagRemoval(
  plan: ResetFlagRemoval[],
  confirmedCount: number,
  backup: (documents: UserDocument[]) => Promise<void>,
  patch: (item: ResetFlagRemoval) => Promise<void>,
) {
  if (plan.length !== confirmedCount)
    throw new ScriptError("Password reset flag count does not match confirmation");
  if (plan.some(({ document }) => !document._rev))
    throw new ScriptError("Document revision is required");
  await backup(plan.map(({ document }) => document));
  for (const item of plan) await patch(item);
}
