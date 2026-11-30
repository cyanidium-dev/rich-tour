import "server-only";

import { type AgencyProfile } from "@/entities/user";
import { getAgencyProfileById } from "@/entities/user/server";

import { getAuthUser } from "./getAuthUser";

export async function getAuthAgencyProfile(): Promise<AgencyProfile | null> {
  const auth = await getAuthUser();

  if (!auth || auth.role !== "agency") {
    return null;
  }

  return getAgencyProfileById(auth.sub);
}
