import { Container } from "@/shared/ui";
import { getTeam } from "@/entities/site-content/server";

import { toTeamMembers } from "../model/teamMembers";
import TeamInfo from "./TeamInfo";
import TeamListDesk from "./TeamListDesk";
import TeamSwiperMob from "./TeamSwiperMob";

export default async function Team() {
  const teamMembers = toTeamMembers(await getTeam());

  if (!teamMembers.length) {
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
