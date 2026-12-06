import "server-only";

import { createClient } from "@sanity/client";

import { getSanityUsersConfig } from "./usersConfig";

const usersClient = createClient(getSanityUsersConfig());

export default usersClient;
