import { beforeEach, expect, it, vi } from "vitest";

import { crmRead } from "@/shared/api/crm-server";

import { getCrmOrdersByClientId } from "./getCrmOrdersByClientId";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/crm-server", () => ({ crmRead: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

it("retains pagination, request fields, deduplication and CRM order values", async () => {
  const first = Array.from({ length: 200 }, (_, index) => ({ id: index + 1, clientname: "Agent" }));
  vi.mocked(crmRead).mockResolvedValueOnce({ dataArray: first });
  vi.mocked(crmRead).mockResolvedValueOnce({
    dataArray: [{ id: 200 }, { id: "201", extra: "kept" }],
  });
  const orders = await getCrmOrdersByClientId("client-1");
  expect(orders).toEqual([...first, { id: "201", extra: "kept" }]);
  const requests = vi.mocked(crmRead).mock.calls;
  const payloads = requests.map(
    ([, payload]) =>
      payload as {
        filter: { clientid: string; workflowid: string; lastid?: number };
        fields: string[];
        orderproductfields: string[];
      },
  );
  expect(requests).toHaveLength(2);
  expect(requests[0]![1]).toMatchObject({
    limit: 200,
    filter: { clientid: "client-1", workflowid: "5" },
  });
  expect(payloads[0]!.filter).not.toHaveProperty("lastid");
  expect(payloads[0]!.fields).toEqual(
    expect.arrayContaining([
      "customfields.Zagalnasumapozayavtsi",
      "customfields.zagalsumabezkomisi",
      "customfields.Tipharchuvannya",
      "customfields.PosilannyanaPidtverdzhennya",
    ]),
  );
  expect(payloads[0]!.orderproductfields).toEqual(
    expect.arrayContaining([
      "name",
      "customfields.Pasport",
      ...[
        "Tarif",
        "Prozhya",
        "Harya",
        "Kondits",
        "Kotedzh",
        "Strahivka",
        "Strahivkasuma",
        "Platnimistsya",
        "Platazamistse",
        "Turzbir",
        "Zagalnasuma",
        "Komisiya",
        "dosplatibezkomisi",
      ].map((key) => `customfields.${key}`),
    ]),
  );
  expect(payloads[1]!.filter).toEqual({ clientid: "client-1", workflowid: "5", lastid: 200 });
  expect(payloads[1]!.fields).toEqual(payloads[0]!.fields);
  expect(payloads[1]!.orderproductfields).toEqual(payloads[0]!.orderproductfields);
  expect(requests[0]![0]).toBe("order/get/");
});

it("retains an empty result for missing CRM dataArray", async () => {
  vi.mocked(crmRead).mockResolvedValue({});
  expect(await getCrmOrdersByClientId("client-1")).toEqual([]);
  expect(crmRead).toHaveBeenCalledTimes(1);
});
