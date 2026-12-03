import Image from "next/image";

import { calendarStatuses } from "./calendarStatuses";

export default function Legend() {
  const legendList = [
    "guaranteed",
    "available",
    "hot",
    "fewSeats",
    "discount",
    "noSeats",
    "specialPrice",
    "tourInRecruitment",
  ];

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-[9px] pt-[7px] pr-4 pb-[18px] pl-5">
      {legendList.map((status) => {
        // Every legend key is defined in calendarStatuses.
        const info = calendarStatuses[status];
        if (!info) return null;
        const { label, image } = info;
        return (
          <li key={status} className="flex min-w-0 items-center gap-x-[6px]">
            <Image src={image} alt="" width={20} height={20} className="shrink-0" />
            <p className="text-10reg">{label}</p>
          </li>
        );
      })}
    </ul>
  );
}
