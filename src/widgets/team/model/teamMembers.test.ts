import { expect, it } from "vitest";

import { toTeamMembers } from "./teamMembers";

const member = {
  _id: "team-1",
  name: "Олена",
  role: "Менеджер",
  instagram: "https://instagram.com/example",
  telegram: null,
  tiktok: null,
  photo: { asset: { url: "/olena.jpg" } },
};

it("maps team members with their photo and socials", () => {
  expect(toTeamMembers([member])).toEqual([
    {
      name: "Олена",
      role: "Менеджер",
      photo: { url: "/olena.jpg", alt: "Олена" },
      socials: { instagram: "https://instagram.com/example", telegram: null, tiktok: null },
    },
  ]);
});

it("skips a member whose photo asset is missing (null) and accepts no team", () => {
  expect(
    toTeamMembers([{ ...member, _id: "team-2", photo: { asset: null } }, member]),
  ).toHaveLength(1);
  expect(toTeamMembers(null)).toEqual([]);
});
