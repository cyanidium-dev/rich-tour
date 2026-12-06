import "server-only";

import { timingSafeEqual } from "node:crypto";

export function isCronAuthorized(request: Request, expectedSecret = process.env.CRON_SECRET) {
  const authorization = request.headers.get("authorization");
  const expected = Buffer.from(`Bearer ${expectedSecret}`);
  const actual = Buffer.from(authorization ?? "");
  return (
    Boolean(expectedSecret) &&
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}
