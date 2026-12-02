import { beforeEach, expect, it, vi } from "vitest";

import { postToCrm } from "@/shared/api/crm-server";

import { emptyTraveler } from "../../model/schemas";
import { sendOrderToCrm } from "./sendOrderToCrm";
import { sendTravelersToCrm } from "./sendTravelersToCrm";

vi.mock("@/shared/api/crm-server", () => ({ postToCrm: vi.fn() }));
beforeEach(() => vi.mocked(postToCrm).mockReset());

const order = {
  requestId: "request-fixture",
  tourId: "tour-fixture",
  crmTravelerIds: ["1"],
  date: "15.12.2026",
  travelersQty: 1,
  name: "Fixture",
  email: "fixture@example.invalid",
  phone: "fixture-phone",
};
const traveler = {
  ...emptyTraveler(),
  name: "Fixture",
  surname: "Traveler",
  birthDate: "01.01.2000",
  passportExpiration: "01.01.2030",
};
const invalid = [null, {}, { dataArray: null }, { dataArray: [0] }, { dataArray: [""] }];

it("reads the created order id from a valid CRM response", async () => {
  vi.mocked(postToCrm).mockResolvedValue({ dataArray: [7, "ignored"] });
  expect(await sendOrderToCrm(order)).toBe("7");
});

it.each([...invalid, { dataArray: [] }, { dataArray: "789" }, { dataArray: { "0": 7 } }])(
  "rejects an order response without an id (%j) on the existing error path",
  async (response) => {
    vi.mocked(postToCrm).mockResolvedValue(response);
    await expect(sendOrderToCrm(order)).rejects.toMatchObject({
      message: "CRM did not return order id",
      cause: { endpoint: "order/set/", response },
    });
  },
);

it("reads traveler contact ids from a valid CRM response", async () => {
  vi.mocked(postToCrm).mockResolvedValue({ dataArray: [11, "12"] });
  expect(await sendTravelersToCrm([traveler, traveler], "request-fixture")).toEqual(["11", "12"]);
});

it.each([...invalid, { dataArray: ["11"] }, { dataArray: "12" }])(
  "rejects a contacts response (%j) that does not list every traveler",
  async (response) => {
    vi.mocked(postToCrm).mockResolvedValue(response);
    await expect(sendTravelersToCrm([traveler, traveler], "request-fixture")).rejects.toMatchObject(
      {
        message: "CRM did not return correct travelers crmIds",
        cause: { endpoint: "contact/set/", expectedContacts: 2, response },
      },
    );
  },
);
