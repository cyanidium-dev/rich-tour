"use client";

import { ComboBox, Input, Label, ListBox } from "@heroui/react";
import { useFilter } from "@react-aria/i18n";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { cn } from "@/shared/lib";
import { AnimatedWrapper, fadeInAnimation, SearchIcon, SelectIcon } from "@/shared/ui";

import { months, searchHref, type SearchOption, type SearchValues } from "../model/searchModel";

type SearchFormProps = {
  variant?: "red" | "black";
  countries: SearchOption[];
  initialCountry?: string | undefined;
  initialMonth?: string | undefined;
};

export default function SearchForm({
  variant = "black",
  countries,
  initialCountry,
  initialMonth,
}: SearchFormProps) {
  const selectedCountry = countries.find((item) => item.key === initialCountry);
  const selectedMonth = months.find((item) => item.key === initialMonth);
  const { control, setValue } = useForm<SearchValues>({
    defaultValues: {
      country: selectedCountry?.key ?? null,
      month: selectedMonth?.key ?? null,
    },
    values: {
      country: selectedCountry?.key ?? null,
      month: selectedMonth?.key ?? null,
    },
  });
  const country = useWatch({ control, name: "country" });
  const month = useWatch({ control, name: "month" });
  const [countryInput, setCountryInput] = useState(selectedCountry?.label ?? "");
  const [monthInput, setMonthInput] = useState(selectedMonth?.label ?? "");

  const [isInputOpen, setIsInputOpen] = useState(false);

  const { startsWith } = useFilter({ sensitivity: "base" });

  const searchLink = searchHref({ country, month });

  return (
    <AnimatedWrapper
      animation={fadeInAnimation({
        y: 30,
        delay: variant === "black" ? 0.8 : 0,
      })}
      className={cn(
        "flex max-w-[325px] flex-col gap-3 md:grid md:grid-cols-3 md:items-center",
        variant === "black" ? "md:max-w-[592px]" : "md:max-w-[550px]",
        "mx-auto px-[14px] py-[18px] md:p-[13px]",
        variant === "black" ? "rounded-full md:bg-black" : "rounded-[40px] bg-main",
      )}
    >
      <div
        className={cn(
          variant === "black"
            ? "flex gap-x-3 bg-black px-[13.5px] py-3 md:bg-transparent md:p-0"
            : "flex flex-col gap-3 bg-main md:flex-row",
          "w-full rounded-full text-14reg md:col-span-2",
        )}
      >
        <ComboBox
          className="min-w-0 flex-1"
          defaultFilter={startsWith}
          inputValue={countryInput}
          selectedKey={country}
          onOpenChange={setIsInputOpen}
          onInputChange={(value) => {
            setCountryInput(value);
            if (!value) setValue("country", null);
          }}
          onSelectionChange={(key) => {
            const next = key === null ? null : String(key);
            setValue("country", next);
            setCountryInput(countries.find((item) => item.key === next)?.label ?? "");
          }}
        >
          <Label className={cn(variant === "black" ? "sr-only" : "text-white")}>Країна</Label>
          <ComboBox.InputGroup
            className={cn(
              variant === "black"
                ? "h-12 w-full rounded-full border-0 bg-white px-[18px] shadow-none md:h-[52px]"
                : "rounded-full border-0 bg-transparent shadow-none",
            )}
          >
            <Input
              // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- HeroUI accepts undefined for the native placeholder; preserve the explicit prop at this library boundary.
              placeholder={(variant === "black" ? "Країна" : undefined) as string}
              className={cn(
                variant === "black"
                  ? "h-full min-w-0 border-0 bg-transparent p-0 text-14reg text-black placeholder:text-black hover:bg-transparent focus:bg-transparent focus:ring-0"
                  : "min-w-0 bg-transparent text-white placeholder:text-white/70",
              )}
            />
            <ComboBox.Trigger
              className={cn(variant === "black" ? "end-[18px] p-0 text-black" : "text-white")}
            >
              <SearchIcon />
            </ComboBox.Trigger>
          </ComboBox.InputGroup>
          <ComboBox.Popover className="bg-white text-black">
            <ListBox>
              {countries.map((item) => (
                <ListBox.Item key={item.key} id={item.key} textValue={item.label}>
                  <Label>{item.label}</Label>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </ComboBox.Popover>
        </ComboBox>

        <ComboBox
          className="min-w-0 flex-1"
          defaultFilter={startsWith}
          inputValue={monthInput}
          selectedKey={month}
          onOpenChange={setIsInputOpen}
          onInputChange={(value) => {
            setMonthInput(value);
            if (!value) setValue("month", null);
          }}
          onSelectionChange={(key) => {
            const next = key === null ? null : String(key);
            setValue("month", next);
            setMonthInput(months.find((item) => item.key === next)?.label ?? "");
          }}
        >
          <Label className={cn(variant === "black" ? "sr-only" : "text-white")}>Місяць</Label>
          <ComboBox.InputGroup
            className={cn(
              variant === "black"
                ? "h-12 w-full rounded-full border-0 bg-white px-[18px] shadow-none md:h-[52px]"
                : "rounded-full border-0 bg-transparent shadow-none",
            )}
          >
            <Input
              // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- HeroUI accepts undefined for the native placeholder; preserve the explicit prop at this library boundary.
              placeholder={(variant === "black" ? "Місяць" : undefined) as string}
              className={cn(
                variant === "black"
                  ? "h-full min-w-0 border-0 bg-transparent p-0 text-14reg text-black placeholder:text-black hover:bg-transparent focus:bg-transparent focus:ring-0"
                  : "min-w-0 bg-transparent text-white placeholder:text-white/70",
              )}
            />
            <ComboBox.Trigger
              className={cn(variant === "black" ? "end-[18px] p-0 text-black" : "text-white")}
            >
              <SelectIcon />
            </ComboBox.Trigger>
          </ComboBox.InputGroup>
          <ComboBox.Popover className="bg-white text-black">
            <ListBox>
              {months.map((item) => (
                <ListBox.Item
                  key={item.key}
                  id={item.key}
                  textValue={item.label}
                  className="text-[10px]"
                >
                  <Label>{item.label}</Label>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </ComboBox.Popover>
        </ComboBox>
      </div>

      <Link
        href={searchLink}
        className={cn(
          'relative flex h-12 w-full items-center justify-center overflow-hidden rounded-full border-[1.5px] border-white bg-transparent px-[14.5px] py-[10px] text-14med text-white transition duration-300 ease-in-out before:absolute before:top-0 before:left-0 before:z-10 before:h-full before:w-0 before:rounded-full before:bg-white before:duration-700 before:ease-in-out before:content-[""] focus-visible:text-black focus-visible:before:w-full active:scale-95 md:h-[52px] xl:hover:text-black xl:hover:before:w-full',
          isInputOpen && "pointer-events-none",
        )}
      >
        <span className="relative z-20">Пошук</span>
      </Link>
    </AnimatedWrapper>
  );
}
