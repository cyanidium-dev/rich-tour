import "server-only";

import { getAgencyById, getAgentById } from "./api/repository";
import { mapAgencyProfile, mapAgentProfile } from "./model/profiles";

export async function getAgentProfileById(id: string) {
  const user = await getAgentById(id);
  return user ? mapAgentProfile(user) : null;
}
export async function getAgencyProfileById(id: string) {
  const user = await getAgencyById(id);
  return user ? mapAgencyProfile(user) : null;
}

export {
  createAgentUser,
  getAgencyById,
  getAgencyByLogin,
  getAgentByEmail,
  getAgentById,
  getAgentsByAgency,
  identityExists,
  updateAgencyUser,
  updateAgentUser,
} from "./api/repository";
export type { AgencyUser, AgentUser } from "./api/repository";
export { getUserIdentityLookup } from "./api/crypto";
