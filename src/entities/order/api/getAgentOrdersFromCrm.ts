import "server-only";

import { crmRead } from "@/shared/api/crm-server";

import { parseCrmOrdersResponse } from "../model/schema";

export async function getAgentOrdersFromCrm(payload: unknown) {
  return parseCrmOrdersResponse(await crmRead("order/get/", payload));
}
