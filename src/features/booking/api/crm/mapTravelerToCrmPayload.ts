import type { BookingRequestTraveler } from "../../model/bookingRequest";
import { needsInsuranceCode } from "../../model/insurance";
import { yesNo } from "./helpers";

export const CRM_IDENTIFICATION_CODE_FIELD = "Identifikatsiiniikod";

type CrmTraveler = {
  typesex: string;
  name: string;
  namelast: string;
  externalid: string;
  findbyArray: string[];
  bdate: string;
  customfields: {
    Telefon: BookingRequestTraveler["phone"];
    Mistseposadki: string;
    Strahivka: string;
    Platnimistsya: string;
    Datanaroya: string;
    Pasport?: string;
    DaTazavpasp?: string;
    Pasportvigotovlyatsya?: string;
    [CRM_IDENTIFICATION_CODE_FIELD]?: string;
  };
};

export function mapTravelerToCrmPayload(
  traveler: BookingRequestTraveler,
  requestId: string,
  index: number,
) {
  const passport = traveler.passport;

  const payload: CrmTraveler = {
    typesex: "man",
    name: traveler.name,
    namelast: traveler.surname,

    externalid: passport || `${requestId}:traveler:${index}`,
    findbyArray: ["externalid"],

    bdate: toCrmDate(traveler.birthDate),

    customfields: {
      Telefon: traveler.phone,
      Mistseposadki: traveler.boardingCity,
      Strahivka: yesNo(traveler.insurance),
      Platnimistsya: yesNo(traveler.frontSeats),
      Datanaroya: toCrmDate(traveler.birthDate),
    },
  };

  // The request schema keeps a validated string code only for travelers who need it.
  if (
    needsInsuranceCode(traveler) &&
    typeof traveler.identificationCode === "string" &&
    traveler.identificationCode
  ) {
    payload.customfields[CRM_IDENTIFICATION_CODE_FIELD] = traveler.identificationCode;
  }

  // Паспорт есть
  if (passport) {
    payload.customfields.Pasport = passport;

    if (traveler.passportExpiration) {
      payload.customfields.DaTazavpasp = toCrmDate(traveler.passportExpiration);
    }
  } else {
    // Паспорт изготавливается
    payload.customfields.Pasportvigotovlyatsya = "Так";
  }

  return payload;
}

function toCrmDate(date: string) {
  // ожидаем DD.MM.YYYY
  const [day, month, year] = date.split(".");

  if (!day || !month || !year) {
    throw new Error(`Invalid date format: ${date}`);
  }

  return `${year}-${month}-${day}`;
}
