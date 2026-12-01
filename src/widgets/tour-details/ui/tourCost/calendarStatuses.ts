import type { StaticImageData } from "next/image";

import availableImage from "../../assets/icons/calendar/available.svg";
import discountImage from "../../assets/icons/calendar/discount.svg";
import fewSeatsImage from "../../assets/icons/calendar/fewSeats.svg";
import guaranteedImage from "../../assets/icons/calendar/guaranteed.svg";
import hotImage from "../../assets/icons/calendar/hot.svg";
import noDepartureImage from "../../assets/icons/calendar/noDeparture.svg";
import noSeatsImage from "../../assets/icons/calendar/noSeats.svg";
import onRequestImage from "../../assets/icons/calendar/onRequest.svg";
import specialPriceImage from "../../assets/icons/calendar/specialPrice.svg";
import tourInRecruitmentImage from "../../assets/icons/calendar/tourInRecruitment.svg";

type CalendarStatus = {
  label: string;
  image: StaticImageData;
  borderColor?: string;
  backgroundColor?: string;
};

export const calendarStatuses: Record<string, CalendarStatus> = {
  guaranteed: {
    label: "Гарантований виїзд",
    image: guaranteedImage,
  },
  available: {
    label: "Місця є",
    image: availableImage,
    borderColor: "#73A91C",
    backgroundColor: "#EAF2DD",
  },
  hot: { label: "Гарячий тур", image: hotImage },
  fewSeats: {
    label: "Мало місць",
    image: fewSeatsImage,
    borderColor: "#FFB429",
    backgroundColor: "#FFF4DF",
  },
  discount: {
    label: "Діє знижка раннього бронювання",
    image: discountImage,
  },
  noSeats: {
    label: "Місць немає",
    image: noSeatsImage,
    borderColor: "#E43A3A",
    backgroundColor: "#FBE2E2",
  },
  specialPrice: {
    label: "Спеціальна ціна - special price",
    image: specialPriceImage,
  },
  tourInRecruitment: {
    label: "Тур в наборі",
    image: tourInRecruitmentImage,
  },
  onRequest: {
    label: "Виїзд під запит",
    image: onRequestImage,
    borderColor: "#4C6FFF",
    backgroundColor: "#E4E9FF",
  },
  noDeparture: {
    label: "Немає виїзду",
    image: noDepartureImage,
    borderColor: "transparent",
  },
};
