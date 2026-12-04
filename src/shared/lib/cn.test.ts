import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { cn, siteTheme } from "./cn";

// Class names are built from parts so that Tailwind does not emit them as utilities.
const c = (...parts: string[]) => parts.join("-");

describe("cn", () => {
  it("joins conditional classes", () => {
    expect(
      cn(c("flex"), false, undefined, null, {
        [c("items", "center")]: true,
        [c("justify", "end")]: false,
      }),
    ).toBe(`flex ${c("items", "center")}`);
  });

  it("keeps a site text style together with a color", () => {
    expect(cn(c("text", "14reg"), c("text", "main"))).toBe(
      `${c("text", "14reg")} ${c("text", "main")}`,
    );
    expect(cn(c("text", "main"), `xl:${c("text", "20med")}`)).toBe(
      `${c("text", "main")} xl:${c("text", "20med")}`,
    );
  });

  it("lets the later of two text styles win", () => {
    expect(cn(c("text", "14reg"), c("text", "16semi"))).toBe(c("text", "16semi"));
  });

  it("lets a className passed from outside override the component's own class", () => {
    const own = `${c("rounded", "xl")} ${c("bg", "white")} ${c("p", "4")}`;
    expect(cn(own, `${c("bg", "main")} ${c("p", "6")}`)).toBe(
      `${c("rounded", "xl")} ${c("bg", "main")} ${c("p", "6")}`,
    );
  });

  it("keeps a site shadow together with a shadow color and replaces another shadow", () => {
    expect(cn(c("shadow", "card"), c("shadow", "black"))).toBe(
      `${c("shadow", "card")} ${c("shadow", "black")}`,
    );
    expect(cn(c("shadow", "card"), c("shadow", "benefits"))).toBe(c("shadow", "benefits"));
  });

  it("keeps a site gradient together with a background color", () => {
    expect(cn(c("bg", "inspiration"), c("bg", "black"))).toBe(
      `${c("bg", "inspiration")} ${c("bg", "black")}`,
    );
  });

  it("treats section spacing as a bottom margin", () => {
    expect(cn(c("section", "spacing"), c("mb", "0"))).toBe(c("mb", "0"));
    expect(cn(c("mb", "0"), c("section", "spacing"))).toBe(c("section", "spacing"));
    expect(cn(c("section", "spacing"), c("mt", "4"))).toBe(
      `${c("section", "spacing")} ${c("mt", "4")}`,
    );
    // An earlier margin on several sides keeps the sides section spacing does not set.
    expect(cn(c("my", "4"), c("section", "spacing"))).toBe(
      `${c("my", "4")} ${c("section", "spacing")}`,
    );
    expect(cn(c("m", "4"), c("section", "spacing"))).toBe(
      `${c("m", "4")} ${c("section", "spacing")}`,
    );
    expect(cn(c("section", "spacing"), c("my", "4"))).toBe(c("my", "4"));
    expect(cn(c("section", "spacing"), c("m", "4"))).toBe(c("m", "4"));
  });

  it("knows every text style, shadow and gradient of the site theme", () => {
    const css = readFileSync(
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../app/globals.css"),
      "utf8",
    );
    const names = (prefix: string) =>
      [...css.matchAll(new RegExp(String.raw`^\s*--${prefix}-([\w-]+):`, "gm"))]
        .map((match) => match[1] ?? "")
        .filter((name) => !name.includes("--"));
    expect(new Set(names("text"))).toEqual(new Set(siteTheme.text));
    expect(new Set(names("shadow"))).toEqual(new Set(siteTheme.shadow));
    expect(new Set(names("background-image"))).toEqual(new Set(siteTheme.backgroundImage));
    expect(new Set(names("breakpoint"))).toEqual(new Set(siteTheme.breakpoint));
    expect(new Set(names("animate"))).toEqual(new Set(siteTheme.animate));
  });
});
