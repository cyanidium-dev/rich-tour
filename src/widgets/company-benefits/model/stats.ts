import { pageText } from "@/shared/lib";

export type BenefitStat = { value: string; description: string };

// Sanity data is external: a field may hold another type than the generated types say.
type StatSource = { value?: unknown; label?: unknown } | null | undefined;

// The counter animates up to the leading number and shows the rest after it (14+).
// The same rule as the value field in Studio, applied to the value as stored, without trimming.
const statValue = /^\d{1,6}\D*$/;

/**
 * Three counters. At each place the value comes from Sanity when it is a number with an optional
 * suffix and the label when it is not blank; otherwise that field is the page's own.
 */
export function benefitStats(
  stats: readonly StatSource[] | null | undefined,
  fallback: readonly { value: string; label: string }[],
): BenefitStat[] {
  return fallback.map((own, index) => {
    const stat = stats?.[index];
    const value = stat?.value;
    const label = stat?.label;
    return {
      value: typeof value === "string" && statValue.test(value) ? value : own.value,
      description: pageText(typeof label === "string" ? label : undefined, own.label),
    };
  });
}
