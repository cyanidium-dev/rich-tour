import "server-only";

import { NextResponse } from "next/server";

export function withBrowserOrigin(handler: (request: Request) => Promise<NextResponse>) {
  return async (request: Request): Promise<NextResponse> => {
    const origin = request.headers.get("origin");
    if (origin !== null) {
      let matches = false;
      try {
        const host = request.headers.get("host") ?? new URL(request.url).host;
        matches = new URL(origin).host.toLowerCase() === host.toLowerCase();
      } catch {
        matches = false;
      }
      if (!matches) return NextResponse.json({ error: "FORBIDDEN_ORIGIN" }, { status: 403 });
    }
    return handler(request);
  };
}
