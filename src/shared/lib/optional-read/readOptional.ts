import { unstable_rethrow } from "next/navigation";

import { formatErrorDetails } from "../errorDetails";

/**
 * How long a page waits for optional data before it renders without it. On a cache miss the page
 * is rendered after its reads, so a slow Sanity must not hold the visitor.
 */
export const OPTIONAL_READ_DEADLINE_MS = 3000;

const timedOut = Symbol("timed out");

/**
 * Reads data a page can be shown without: when the read fails or is slower than the deadline, the
 * problem is logged and the fallback is returned (the widget then shows its own content or hides
 * the block). Errors Next.js throws to control rendering are passed on. The request itself is not
 * aborted: an abort signal would stop Next.js from sharing one request between parts of a page.
 *
 * @param label names the data in the log, e.g. `Page content "homePage"`.
 */
export async function readOptional<T, F>(
  label: string,
  read: () => Promise<T>,
  fallback: F,
): Promise<T | F> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<typeof timedOut>((resolve) => {
    timer = setTimeout(() => resolve(timedOut), OPTIONAL_READ_DEADLINE_MS);
  });
  try {
    const result = await Promise.race([read(), deadline]);
    if (result !== timedOut) return result;
    console.error(
      `${label} took longer than ${String(OPTIONAL_READ_DEADLINE_MS)} ms; the page is shown without it.`,
    );
    return fallback;
  } catch (error) {
    unstable_rethrow(error);
    console.error(`${label} could not be loaded:`, formatErrorDetails(error));
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
