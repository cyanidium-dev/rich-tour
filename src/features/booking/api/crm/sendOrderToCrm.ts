import { z } from "zod";

import { postToCrm } from "@/shared/api/crm-server";

import { mapBookingToCrmOrder } from "./mapBookingToCrmOrder";

type SendOrderParams = {
  requestId: string;
  tourId: string | number;
  crmTravelerIds: string[];
  date: string;
  travelersQty: number;
  message?: string | undefined;
  crmUserId?: number | null;
  name: string;
  email: string;
  phone: string;
};

// A response without an id list takes the existing "did not return order id" path.
const orderResponseSchema = z.object({ dataArray: z.array(z.unknown()) });

export async function sendOrderToCrm(params: SendOrderParams) {
  const payload = mapBookingToCrmOrder(params);
  const data = await postToCrm(payload, "order/set/");

  const parsed = orderResponseSchema.safeParse(data);
  const orderId = parsed.success ? parsed.data.dataArray[0] : undefined;

  if (!orderId) {
    throw new Error("CRM did not return order id", {
      cause: { endpoint: "order/set/", response: data },
    });
  }

  return String(orderId);
}
