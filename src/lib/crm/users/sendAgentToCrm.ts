import { postToCrm } from "@/shared/api/crm-server";

interface SendAgentToCrmParams {
  externalId: string;
  fullName: string;

  phone: string;
  email: string;

  website?: string;
  license?: string;
  city?: string;
  taxForm?: string;
  legalCompanyName?: string;
}

export async function sendAgentToCrm({
  externalId,
  fullName,
  phone,
  email,
  website,
  license,
  city,
  taxForm,
  legalCompanyName,
}: SendAgentToCrmParams): Promise<string> {
  const payloadItem: {
    externalid: string;
    typesex: string;
    name: string;
    findbyArray: string[];
    emails: string[];
    phones: string[];
    customfields: Record<string, string | undefined>;
  } = {
    externalid: externalId,
    typesex: "man",
    name: fullName,

    findbyArray: ["externalid"],

    emails: [email],
    phones: [phone],

    customfields: {
      Vebsait: website,
      Litsenziya: license,
      Misto: city,
      taxForm,
      legalCompanyName,
    },
  };

  const data = await postToCrm([payloadItem], "contact/set/");

  const crmId = data?.dataArray?.[0];
  if (!crmId) {
    throw new Error("CRM did not return agent crmId");
  }

  return String(crmId);
}
