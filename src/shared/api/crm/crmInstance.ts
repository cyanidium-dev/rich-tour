import "server-only";

import axios from "axios";
import type { CreateAxiosDefaults } from "axios";

const crmInstance = axios.create(
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Axios accepts an undefined baseURL at runtime; preserve the existing explicit key without changing the SDK declaration.
  {
    baseURL: process.env.CRM_API_URL,
    timeout: 60_000,
  } as CreateAxiosDefaults,
);

export default crmInstance;
