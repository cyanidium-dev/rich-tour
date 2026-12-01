import { sanityClient as client, SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";
import { Container } from "@/shared/ui";
import { allTeamQuery } from "@/lib/sanity/queries";

import type { RawTeamMember } from "../model/types";
import TeamInfo from "./TeamInfo";
import TeamListDesk from "./TeamListDesk";
import TeamSwiperMob from "./TeamSwiperMob";

export default async function Team() {
  const team = await client.fetch<RawTeamMember[] | null>(
    allTeamQuery,
    {},
    sanityFetchOptions(300, [SANITY_CACHE_TAGS.team]),
  );
  const teamMembers = team?.map(({ name, role, photo, instagram, telegram, tiktok }) => ({
    name,
    role,
    photo: { url: photo.asset.url, alt: name },
    socials: {
      instagram,
      telegram,
      tiktok,
    },
  }));

  if (!teamMembers || !teamMembers.length) {
    return null;
  }

  return (
    <section className="mb-[148px] xl:mb-[180px]">
      <TeamInfo />
      <Container>
        <TeamListDesk teamMembers={teamMembers} />
      </Container>
      <TeamSwiperMob teamMembers={teamMembers} />
    </section>
  );
}
