import { NextResponse } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PATCH as agency } from "./agency/profile/route";
import { PATCH as agent } from "./agent/profile/route";
import { POST as password } from "./auth/change-password/route";
import { POST as login } from "./auth/login/route";
import { POST as logout } from "./auth/logout/route";
import { POST as signup } from "./auth/sign-up/route";
import { POST as booking } from "./booking/route";
import { POST as review } from "./reviews/route";

vi.mock("server-only", () => ({}));
const handlers = vi.hoisted(() => ({
  login: vi.fn(),
  signup: vi.fn(),
  password: vi.fn(),
  booking: vi.fn(),
  agent: vi.fn(),
  agency: vi.fn(),
}));
vi.mock("@/features/auth/server", () => ({
  handleLogin: handlers.login,
  handleSignUp: handlers.signup,
  handleChangePassword: handlers.password,
}));
vi.mock("@/features/booking/server", () => ({ handleBooking: handlers.booking }));
vi.mock("@/features/profile-edit/server", () => ({
  handleAgentProfile: handlers.agent,
  handleAgencyProfile: handlers.agency,
}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { withConfig: vi.fn() } }));

const routes = [
  { name: "login", call: login, spy: handlers.login, method: "POST", path: "/api/auth/login" },
  { name: "logout", call: logout, spy: undefined, method: "POST", path: "/api/auth/logout" },
  { name: "signup", call: signup, spy: handlers.signup, method: "POST", path: "/api/auth/sign-up" },
  {
    name: "password",
    call: password,
    spy: handlers.password,
    method: "POST",
    path: "/api/auth/change-password",
  },
  { name: "booking", call: booking, spy: handlers.booking, method: "POST", path: "/api/booking" },
  { name: "review", call: review, spy: undefined, method: "POST", path: "/api/reviews" },
  { name: "agent", call: agent, spy: handlers.agent, method: "PATCH", path: "/api/agent/profile" },
  {
    name: "agency",
    call: agency,
    spy: handlers.agency,
    method: "PATCH",
    path: "/api/agency/profile",
  },
] satisfies {
  name: string;
  call: (request: Request) => Promise<Response>;
  spy: typeof handlers.login | undefined;
  method: string;
  path: string;
}[];
function request(route: (typeof routes)[number], origin?: string) {
  return new Request(`https://site.example${route.path}`, {
    method: route.method,
    headers: { host: "site.example", ...(origin ? { origin } : {}) },
    body: "{}",
  });
}
beforeEach(() => {
  vi.clearAllMocks();
  for (const handler of Object.values(handlers))
    handler.mockResolvedValue(NextResponse.json({ fixture: true }));
});
afterEach(() => vi.restoreAllMocks());
it.each(routes)("rejects foreign Origin before the $name handler", async (route) => {
  const req = request(route, "https://foreign.example");
  const json = vi.spyOn(req, "json");
  const response = await route.call(req);
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "FORBIDDEN_ORIGIN" });
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(json).not.toHaveBeenCalled();
  if (route.spy) expect(route.spy).not.toHaveBeenCalled();
});
for (const mode of ["same", "missing"] as const) {
  it.each(routes)(`allows ${mode} Origin to reach the $name handler`, async (route) => {
    const response = await route.call(
      request(route, mode === "same" ? "https://site.example" : undefined),
    );
    expect(response.status).toBe(route.name === "review" ? 400 : 200);
    if (route.spy) expect(route.spy).toHaveBeenCalledOnce();
    if (route.name === "logout") expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
}
it.each(["null", "fixture-invalid-origin", "https://site.example:444"])(
  "rejects malformed or different-port Origin %s",
  async (origin) => {
    expect((await login(request(routes[0]!, origin))).status).toBe(403);
    expect(handlers.login).not.toHaveBeenCalled();
  },
);
it("compares Origin to Host rather than an internal request URL", async () => {
  const req = new Request("http://internal.example/api/auth/login", {
    method: "POST",
    headers: { host: "site.example", origin: "https://site.example" },
    body: "{}",
  });
  expect((await login(req)).status).toBe(200);
  expect(handlers.login).toHaveBeenCalledOnce();
});
