import { afterEach, expect, it, vi } from "vitest";

import config from "./next.config";

afterEach(() => vi.unstubAllEnvs());
it.each(["production", "development"])(
  "sets the exact security policy and headers for all paths in %s",
  async (environment) => {
    vi.stubEnv("NODE_ENV", environment);
    expect(config.poweredByHeader).toBe(false);
    const rules = await config.headers!();
    const index = rules.findIndex((rule) => rule.source === "/:path*");
    expect(index).toBeGreaterThanOrEqual(0);
    const headers = Object.fromEntries(rules[index]!.headers.map(({ key, value }) => [key, value]));
    expect(headers).toEqual({
      "Content-Security-Policy": [
        "default-src 'self'",
        `script-src 'self' 'unsafe-inline'${environment === "development" ? " 'unsafe-eval'" : ""}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://cdn.sanity.io",
        "media-src 'self' https://cdn.sanity.io",
        "font-src 'self'",
        `connect-src 'self'${environment === "development" ? " ws:" : ""}`,
        "frame-src https://www.youtube-nocookie.com",
        "frame-ancestors 'none'",
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
      ].join("; "),
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    });
    const previewIndex = rules.findIndex((rule) => rule.source === "/tours/preview/:path*");
    expect(previewIndex).toBeGreaterThan(index);
    const preview = {
      ...headers,
      ...Object.fromEntries(rules[previewIndex]!.headers.map(({ key, value }) => [key, value])),
    };
    expect(preview["Referrer-Policy"]).toBe("no-referrer");
    expect(preview["Cache-Control"]).toBe("private, no-store, max-age=0");
    expect(preview["X-Robots-Tag"]).toBe("noindex, nofollow");
    expect(preview["Content-Security-Policy"]).toBe(headers["Content-Security-Policy"]);
    expect(preview).not.toHaveProperty("Strict-Transport-Security");
  },
);
