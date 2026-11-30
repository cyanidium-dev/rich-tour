import "server-only";

import { getAgencyById, getAgentById } from "@/lib/sanity/users/repository";

import { mapAgencyProfile, mapAgentProfile } from "./model/profiles";

export async function getAgentProfileById(id: string) {
  const user = await getAgentById(id);
  return user ? mapAgentProfile(user) : null;
}
export async function getAgencyProfileById(id: string) {
  const user = await getAgencyById(id);
  return user ? mapAgencyProfile(user) : null;
}
export { getAgentsByAgency } from "@/lib/sanity/users/repository";
