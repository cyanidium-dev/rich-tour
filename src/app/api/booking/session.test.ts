import { cookies } from "next/headers";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createSessionToken } from "@/entities/session/token";
import { getAgentById } from "@/entities/user/server";

import { POST } from "./route";

const { sendOrderToCrm } = vi.hoisted(() => ({
  sendOrderToCrm: vi.fn(async () => "fixture-order"),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/entities/user/api/repository", () => ({
  getAgentById: vi.fn(),
  getAgencyById: vi.fn(),
}));
vi.mock("@/features/booking/api/crm/sendTravelersToCrm", () => ({
  sendTravelersToCrm: vi.fn(async () => ["fixture-traveler"]),
}));
vi.mock("@/features/booking/api/crm/sendOrderToCrm", () => ({
  sendOrderToCrm,
}));
vi.mock("@/shared/api/server", () => ({
  sanityClient: {
    fetch: vi.fn(async () => ({
      _id: "fixture-departure",
      crmNumber: "fixture-tour",
      startDate: "2026-12-15",
      price: 100,
    })),
  },
}));

const hash = "fixture-stored-hash";
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("JWT_SECRET", "fixture-session-key-for-security-tests-only");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-15T12:00:00Z"));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
it.each(["deleted", "not-approved"])(
  "books as a guest when the agent behind a valid JWT is %s",
  async (state) => {
    const token = await createSessionToken(
      { sub: "agent.fixture", role: "agent", crmId: "999" },
      hash,
      false,
    );
    vi.mocked(cookies).mockResolvedValue({ get: () => ({ value: token }) } as unknown as Awaited<
      ReturnType<typeof cookies>
    >);
    vi.mocked(getAgentById).mockResolvedValue(
      state === "deleted"
        ? null
        : {
            _id: "agent.fixture",
            _rev: "fixture",
            email: "agent@example.invalid",
            companyName: "Fixture",
            legalCompanyName: "Fixture",
            phone: "fixture-phone",
            edrpou: "fixture",
            city: "Fixture",
            taxForm: "fop",
            isApproved: false,
            crmId: "42",
            password: { plain: "fixture-password", hash },
          },
    );
    const body = {
      requestId: "550e8400-e29b-41d4-a716-446655440000",
      tourId: "fixture-tour",
      date: "15.12.2026",
      travelersQty: 1,
      email: "fixture@example.com",
      phone: "+38 (067) 123-45-67",
      travelers: [
        {
          name: "Fixture",
          surname: "Traveler",
          phone: "+38 (067) 123-45-67",
          birthDate: "01.01.2000",
          passport: "",
          passportExpiration: "",
          boardingCity: "Fixture",
          insurance: false,
          frontSeats: false,
          passportInProgress: true,
        },
      ],
    };
    const response = await POST(
      new Request("http://localhost/api/booking", { method: "POST", body: JSON.stringify(body) }),
    );
    expect(await response.json()).toEqual({ status: "ok", crmOrderId: "fixture-order" });
    expect(response.status).toBe(200);
    expect(getAgentById).toHaveBeenCalledWith("agent.fixture");
    expect(sendOrderToCrm).toHaveBeenCalledWith(expect.objectContaining({ crmUserId: null }));
  },
);
