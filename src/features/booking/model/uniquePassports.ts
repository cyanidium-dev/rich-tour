import type { RefinementCtx } from "zod";

export const duplicatePassportError = "Цей номер паспорта вже вказано для іншого туриста";

export function validateUniquePassports(
  travelers: { passport?: string | null | undefined }[],
  ctx: RefinementCtx,
) {
  const seen = new Set<string>();
  travelers.forEach((traveler, index) => {
    if (!traveler.passport) return;
    const passport = traveler.passport.trim().toUpperCase();
    if (seen.has(passport)) {
      ctx.addIssue({ code: "custom", path: [index, "passport"], message: duplicatePassportError });
    }
    seen.add(passport);
  });
}
