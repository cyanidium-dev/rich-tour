import { z } from "zod";

import { postToCrm } from "@/shared/api/crm-server";

import type { BookingRequestTraveler } from "../../model/bookingRequest";
import { mapTravelerToCrmPayload } from "./mapTravelerToCrmPayload";

// A response without an id list takes the existing "did not return correct crmIds" path.
const contactsResponseSchema = z.object({
  dataArray: z.array(z.unknown()),
});

export async function sendTravelersToCrm(
  travelers: BookingRequestTraveler[],
  requestId: string,
): Promise<string[]> {
  const payload = travelers.map((traveler, index) =>
    mapTravelerToCrmPayload(traveler, requestId, index),
  );

  const data = await postToCrm(payload, "contact/set/");

  const parsed = contactsResponseSchema.safeParse(data);
  const crmIds = parsed.success ? parsed.data.dataArray : undefined;

  if (!crmIds || crmIds.length !== travelers.length) {
    throw new Error("CRM did not return correct travelers crmIds", {
      cause: {
        endpoint: "contact/set/",
        expectedContacts: travelers.length,
        response: data,
      },
    });
  }

  return crmIds.map(String);
}
