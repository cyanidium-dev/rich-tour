import { readOptional } from "@/shared/lib";
import { Container } from "@/shared/ui";
import { getTeam } from "@/entities/site-content/server";

import { toTeamMembers } from "../model/teamMembers";
import TeamInfo from "./TeamInfo";
import TeamListDesk from "./TeamListDesk";
import TeamSwiperMob from "./TeamSwiperMob";

export default async function Team({ text }: { text?: string | null | undefined }) {
  const teamMembers = toTeamMembers(await readOptional("Team", () => getTeam(), []));

  if (!teamMembers.length) {
    return null;
  }

  return (
    <section className="section-spacing">
      <TeamInfo text={text} />
      <Container>
        <TeamListDesk teamMembers={teamMembers} />
      </Container>
      <TeamSwiperMob teamMembers={teamMembers} />
    </section>
  );
}
