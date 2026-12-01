export type SiteContacts = {
  address?: string | null;
  map?: string | null;
  phone_1?: string | null;
  phone_2?: string | null;
  phone_3?: string | null;
  email?: string | null;
  working?: string | null;
  weekend?: string | null;
  instagram?: string | null;
  facebook?: string | null;
};

export type RawDocument = { name: string; doc: { asset: { url: string } } };

export type RawTeamMember = {
  name: string;
  role: string;
  photo: { asset: { url: string } };
  instagram?: string;
  telegram?: string;
  tiktok?: string;
};

export type SiteSettings = {
  agentContract?: { asset?: { url?: string } };
  touristContract?: { asset?: { url?: string } };
  telegram?: string;
};
