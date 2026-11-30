import { NextResponse } from "next/server";

import { withBrowserOrigin } from "@/shared/lib/server";

async function logout() {
  const response = NextResponse.json({ success: true });

  response.cookies.set("auth_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
export const POST = withBrowserOrigin(logout);
