export type TeamMember = {
  name: string;
  photo: { url: string; alt: string };
  role: string;
  // Sanity returns null for an empty link; TeamCard skips null and undefined alike.
  socials: {
    instagram?: string | null;
    telegram?: string | null;
    tiktok?: string | null;
  };
};
