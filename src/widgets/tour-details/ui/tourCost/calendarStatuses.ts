import type { StaticImageData } from "next/image";

import imageAsset33 from "../../assets/icons/calendar/available.svg";
import imageAsset34 from "../../assets/icons/calendar/discount.svg";
import imageAsset35 from "../../assets/icons/calendar/fewSeats.svg";
import imageAsset36 from "../../assets/icons/calendar/guaranteed.svg";
import imageAsset37 from "../../assets/icons/calendar/hot.svg";
import imageAsset38 from "../../assets/icons/calendar/noDeparture.svg";
import imageAsset39 from "../../assets/icons/calendar/noSeats.svg";
import imageAsset40 from "../../assets/icons/calendar/onRequest.svg";
import imageAsset41 from "../../assets/icons/calendar/specialPrice.svg";
import imageAsset42 from "../../assets/icons/calendar/tourInRecruitment.svg";

type CalendarStatus = {
  label: string;
  image: StaticImageData;
  borderColor?: string;
  backgroundColor?: string;
};

export const calendarStatuses: Record<string, CalendarStatus> = {
  guaranteed: {
    label: "Гарантований виїзд",
    image: imageAsset36,
  },
  available: {
    label: "Місця є",
    image: imageAsset33,
    borderColor: "#73A91C",
    backgroundColor: "#EAF2DD",
  },
  hot: { label: "Гарячий тур", image: imageAsset37 },
  fewSeats: {
    label: "Мало місць",
    image: imageAsset35,
    borderColor: "#FFB429",
    backgroundColor: "#FFF4DF",
  },
  discount: {
    label: "Діє знижка раннього бронювання",
    image: imageAsset34,
  },
  noSeats: {
    label: "Місць немає",
    image: imageAsset39,
    borderColor: "#E43A3A",
    backgroundColor: "#FBE2E2",
  },
  specialPrice: {
    label: "Спеціальна ціна - special price",
    image: imageAsset41,
  },
  tourInRecruitment: {
    label: "Тур в наборі",
    image: imageAsset42,
  },
  onRequest: {
    label: "Виїзд під запит",
    image: imageAsset40,
    borderColor: "#4C6FFF",
    backgroundColor: "#E4E9FF",
  },
  noDeparture: {
    label: "Немає виїзду",
    image: imageAsset38,
    borderColor: "transparent",
  },
};
