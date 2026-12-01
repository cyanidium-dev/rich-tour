import { Container } from "@/shared/ui";
import { getTeam } from "@/entities/site-content/server";

import TeamInfo from "./TeamInfo";
import TeamListDesk from "./TeamListDesk";
import TeamSwiperMob from "./TeamSwiperMob";

export default async function Team() {
  const team = await getTeam();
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
