import type { AgentProfile } from "@/entities/user";

import AgentInfoFormWithNotifications from "./AgentInfoFormWithNotifications";

export default function AgentInfoSection({ user }: { user: AgentProfile }) {
  return (
    <AgentInfoFormWithNotifications
      initialData={{
        email: user.email,
        companyName: user.companyName,
        legalCompanyName: user.legalCompanyName,
        phone: user.phone,
        edrpou: user.edrpou,
        city: user.city,
        site: user.site ?? "",
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older Sanity agent profiles can omit the tax form.
        taxForm: user.taxForm ?? "",
      }}
    />
  );
}
