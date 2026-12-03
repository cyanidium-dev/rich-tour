import type { TourProgramListItem } from "@/entities/tour";

export type ProgramListProps = { programList?: TourProgramListItem[] | undefined };
export type ProgramListItemProps = { programItem: TourProgramListItem; idx: number };
