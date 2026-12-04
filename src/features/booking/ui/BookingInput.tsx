"use client";

import type { ComponentProps, FocusEvent, InputHTMLAttributes } from "react";
import { Controller, useFormContext, type FieldPath } from "react-hook-form";

import { cn } from "@/shared/lib";
import { MaskedInput, type InputMask } from "@/shared/ui";

import type { BookingValues } from "../model/schemas";

type Props = {
  fieldName: FieldPath<BookingValues>;
  placeholder?: string;
  as?: "textarea";
  mask?: InputMask;
  inputType?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  inlineError?: boolean;
  labelClassName?: string;
  fieldFontSize?: string;
  disabled?: boolean | undefined;
  onFocus?: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onChange?: ComponentProps<typeof MaskedInput>["onChange"];
};
export default function BookingInput({
  fieldName,
  placeholder,
  as,
  mask,
  inputType = "text",
  inputMode,
  inlineError = false,
  labelClassName = "",
  fieldFontSize = "text-12reg",
  disabled,
  onFocus,
  onChange,
}: Props) {
  const { register, control, getFieldState, formState } = useFormContext<BookingValues>();
  const name = fieldName;
  const { error, isTouched } = getFieldState(name, formState);
  const visible = !!error && (isTouched || formState.isSubmitted);
  const props = {
    placeholder,
    "aria-label": placeholder,
    type: inputType,
    inputMode,
    autoComplete: "on",
    disabled,
    onFocus,
    className: cn(
      "relative w-full px-4 py-3 h-10 text-black placeholder-black border rounded-md outline-none resize-none transition duration-300 ease-out",
      as === "textarea" && "h-[105px]",
      fieldFontSize,
      visible ? "border-red" : "border-black",
      disabled && "opacity-50 cursor-not-allowed bg-disabled",
    ),
  };
  return (
    <label className={cn("relative flex w-full flex-col", labelClassName)}>
      <div className="relative">
        {mask ? (
          <Controller
            name={name}
            control={control}
            render={({ field }) => (
              <MaskedInput
                {...props}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={String(field.value ?? "")}
                maskType={mask}
                onChange={onChange ?? field.onChange}
              />
            )}
          />
        ) : as === "textarea" ? (
          <textarea {...props} {...register(name)} />
        ) : (
          <input {...props} {...register(name)} onChange={onChange ?? register(name).onChange} />
        )}
      </div>
      {visible && (
        <p
          className={cn(
            inlineError ? "mt-1" : "absolute bottom-[-12px] left-2",
            "text-9reg text-red",
          )}
        >
          {error.message}
        </p>
      )}
    </label>
  );
}
