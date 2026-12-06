const kyivDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" });

export function kyivDay(date: Date) {
  return kyivDate.format(date);
}
