import type { AllTeamQueryResult } from "@/shared/api";

import type { TeamMember } from "./types";

// Sanity returns a null asset when the photo file is missing; such a member has no image and is skipped.
export function toTeamMembers(team: AllTeamQueryResult | null): TeamMember[] {
  return (team ?? []).flatMap(({ name, role, photo, instagram, telegram, tiktok }) =>
    photo.asset
      ? [
          {
            name,
            role,
            photo: { url: photo.asset.url, alt: name },
            socials: { instagram, telegram, tiktok },
          },
        ]
      : [],
  );
}
