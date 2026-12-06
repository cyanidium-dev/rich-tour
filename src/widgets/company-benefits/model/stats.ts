export type BenefitStat = { value: string; description: string };

type StatSource = { value?: string | null; label?: string | null } | null | undefined;

// The counter animates up to the leading number and shows the rest after it (14+).
const statValue = /^\d{1,6}\D*$/;

/**
 * Three counters, each from Sanity when its value is a number with an optional suffix and its label
 * is not blank, otherwise the page's own counter at that place.
 */
export function benefitStats(
  stats: readonly StatSource[] | null | undefined,
  fallback: readonly { value: string; label: string }[],
): BenefitStat[] {
  return fallback.map((own, index) => {
    const stat = stats?.[index];
    const value = stat?.value?.trim();
    const label = stat?.label;
    return value && statValue.test(value) && typeof label === "string" && label.trim()
      ? { value, description: label }
      : { value: own.value, description: own.label };
  });
}
