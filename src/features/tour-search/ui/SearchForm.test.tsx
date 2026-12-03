// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import React from "react";
import type { InputHTMLAttributes, PropsWithChildren } from "react";
import { afterEach, expect, it, vi } from "vitest";

import SearchForm from "./SearchForm";

const inputs = vi.hoisted(
  () => [] as { hasPlaceholder: boolean; placeholder: string | undefined }[],
);
vi.mock("@heroui/react", () => {
  const Root = ({ children }: PropsWithChildren) => React.createElement("div", null, children);
  return {
    ComboBox: Object.assign(Root, { InputGroup: Root, Trigger: Root, Popover: Root }),
    Input: (props: InputHTMLAttributes<HTMLInputElement>) => {
      inputs.push({
        hasPlaceholder: Object.hasOwn(props, "placeholder"),
        placeholder: props.placeholder,
      });
      return React.createElement("input", props);
    },
    Label: Root,
    ListBox: Object.assign(Root, { Item: Root, ItemIndicator: Root }),
  };
});
vi.mock("@/shared/ui", () => ({
  AnimatedWrapper: ({ children }: PropsWithChildren) => React.createElement("div", null, children),
  fadeInAnimation: () => ({}),
  SearchIcon: () => null,
  SelectIcon: () => null,
}));
afterEach(() => {
  cleanup();
  inputs.length = 0;
});

it.each(["red", "black"] as const)(
  "preserves explicit placeholder props for the %s form",
  (variant) => {
    render(<SearchForm variant={variant} countries={[]} />);
    const expected = variant === "black" ? ["Країна", "Місяць"] : [undefined, undefined];
    expect(inputs.length).toBeGreaterThanOrEqual(2);
    expect(inputs.every((input) => input.hasPlaceholder)).toBe(true);
    expect(inputs.slice(-2).map((input) => input.placeholder)).toEqual(expected);
  },
);
