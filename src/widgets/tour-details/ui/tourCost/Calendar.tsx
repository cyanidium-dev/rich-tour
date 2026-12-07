"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ComponentProps } from "react";
import {
  DayPicker,
  getDefaultClassNames,
  TZDate,
  type ClassNames,
  type DayButtonProps,
  type Locale,
} from "react-day-picker";
import { uk } from "react-day-picker/locale";

import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";
import { BookingWithButton } from "@/features/booking";

import DayButton from "./DayButton";
import Legend from "./Legend";

import "react-day-picker/style.css";

import { cn } from "@/shared/lib";
import { useCurrency } from "@/entities/currency";
import type { Tour } from "@/entities/tour";

import styles from "./Calendar.module.css";
import { isBookableDay } from "./calendarDates";
import { DepartureTooltipProvider, useDepartureTooltip } from "./DepartureTooltip";

type CalendarProps = {
  isLogin: boolean;
  tour: Tour;
  companyName: string | undefined;
  email: string | undefined;
  phone: string | undefined;
  preview?: boolean;
};

type CalendarDayConfig = Omit<ComponentProps<typeof DayButton>, keyof DayButtonProps>;
const CalendarDayContext = createContext<CalendarDayConfig | null>(null);

// Keep the component identity stable so opening details never replaces the focused button.
function CalendarDayButton(props: DayButtonProps) {
  const config = useContext(CalendarDayContext);
  if (!config) throw new Error("CalendarDayButton requires CalendarDayContext");
  return <DayButton {...props} {...config} />;
}

function TourDayPicker(props: ComponentProps<typeof DayPicker>) {
  const tooltip = useDepartureTooltip();
  return (
    <DayPicker
      {...props}
      onMonthChange={(month) => {
        tooltip?.close();
        props.onMonthChange?.(month);
      }}
    />
  );
}

export default function Calendar({ isLogin, tour, preview = false, ...userData }: CalendarProps) {
  const [selected, setSelected] = useState<Date>();
  const [bookingRequest, setBookingRequest] = useState<{ id: number; date: string }>();
  const [tooltipMonth, setTooltipMonth] = useState("");
  const defaultClassNames = getDefaultClassNames();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { convert, selected: currency } = useCurrency();

  const customUk: Locale = {
    ...uk,
    localize: {
      ...uk.localize,
      month: (n, opts) => {
        const base = uk.localize.month(n, opts);
        return base.charAt(0).toUpperCase() + base.slice(1);
      },
      day: (n, opts) => {
        const base = uk.localize.day(n, opts);
        return base.charAt(0).toUpperCase() + base.slice(1);
      },
    },
  };

  const timeZone = "Europe/Kyiv";
  const today = TZDate.tz(timeZone);
  const nextYear = today.getFullYear() + 1;

  const initialMonth = new TZDate(today.getFullYear(), today.getMonth(), 1, timeZone);
  const maxDate = new TZDate(nextYear, 11, 31, timeZone);

  const tourDepartures = tour.tourDepartures;

  const requestBooking = (date: string) => {
    setBookingRequest((current) => ({ id: (current?.id ?? 0) + 1, date }));
  };
  const requestedBookingDate = preview ? null : searchParams.get("book");
  const [seenBookingDate, setSeenBookingDate] = useState<string | null>(null);
  if (requestedBookingDate !== seenBookingDate) {
    setSeenBookingDate(requestedBookingDate);
    if (requestedBookingDate) requestBooking(requestedBookingDate);
  }

  const query = searchParams.toString();
  useEffect(() => {
    if (!requestedBookingDate) return;
    const params = new URLSearchParams(query);
    params.delete("book");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [requestedBookingDate, query, pathname, router]);

  const calendarClassNamesLoggedIn = {
    month_caption: "px-2 py-[18px] text-14med",
    caption_label: "hidden",
    dropdown: cn(
      "bg-white appearance-none",
      styles.dropdownBackground,
      "bg-no-repeat bg-[right_8px_center] bg-[length:16px_16px] pr-6 outline-none text-16reg cursor-pointer",
    ),

    day: "w-full text-16reg",
    weekday: "mt-[10px] py-3 text-16reg",
    week: cn(isLogin && tour.agencyCommission ? "h-[74px] md:h-[57.5px]" : "h-[57.5px]"),
    chevron: "size-[18px]",
    today: "text-main",
    month_grid: "w-full table-fixed",
    nav: cn(defaultClassNames.nav, "gap-x-2 pt-[10px] pr-1"),
  } satisfies Partial<ClassNames>;

  const calendarClassNamesGuest = {
    ...calendarClassNamesLoggedIn,

    day: "text-14reg",
    week: "h-[49px]",
    weekday: "mt-[6px] py-2 text-14reg",
  } satisfies Partial<ClassNames>;

  return (
    <div className="mx-auto flex w-full min-w-0 flex-col gap-y-7">
      <AnimatedWrapper
        animation={fadeInAnimation({ y: 30, delay: 0.4 })}
        className="rounded-[28px] border border-black"
      >
        <p className="border-b border-lightGrey pt-4 pr-3 pb-3 pl-4 text-center text-16semi">
          Дати виїздів та ціни
        </p>
        <DepartureTooltipProvider resetKey={tooltipMonth} currency={currency} convert={convert}>
          <CalendarDayContext.Provider
            value={{
              isLogin,
              agencyCommission: tour.agencyCommission,
              currency,
              convert,
              tourDepartures,
              readOnly: preview,
              openBooking: (dateStr, departureId) => {
                if (preview) return;
                if (departureId !== tour.selectedDepartureId) {
                  const params = new URLSearchParams(query);
                  params.set("departure", departureId);
                  params.set("book", dateStr);
                  router.push(`${pathname}?${params.toString()}`, { scroll: false });
                  return;
                }
                requestBooking(dateStr);
              },
            }}
          >
            <TourDayPicker
              animate
              mode="single"
              locale={customUk}
              timeZone={timeZone}
              today={today}
              captionLayout="dropdown-years"
              selected={selected}
              onSelect={setSelected}
              onMonthChange={(month) => setTooltipMonth(month.toISOString())}
              fixedWeeks={true}
              showOutsideDays
              disabled={(date) => !isBookableDay(date, tourDepartures, today)}
              startMonth={initialMonth}
              endMonth={maxDate}
              components={{ DayButton: CalendarDayButton }}
              className={cn("pr-3 pl-3", isLogin && "rdp-full")}
              classNames={{
                ...(isLogin ? calendarClassNamesLoggedIn : calendarClassNamesGuest),
                months: cn(isLogin ? "w-full max-w-none" : defaultClassNames.months),
              }}
            />
          </CalendarDayContext.Provider>
        </DepartureTooltipProvider>
        <Legend />
      </AnimatedWrapper>
      {isLogin && tour.agencyCommission && (
        <p className="text-center font-semibold">*Друга вказана ціна це комісія для агента</p>
      )}
      {!preview && (
        <BookingWithButton
          {...userData}
          initialDate={bookingRequest?.date ?? null}
          buttonStyles="w-full h-12 text-14med"
          tour={tour}
          openRequest={bookingRequest?.id}
        />
      )}
    </div>
  );
}
