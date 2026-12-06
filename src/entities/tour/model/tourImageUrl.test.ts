import { describe, expect, it } from "vitest";

import { tourImageUrl } from "./tourImageUrl";

const original = "https://cdn.sanity.io/images/project/production/example-2400x1200.jpg";

describe("tourImageUrl", () => {
  it("uses the selected frame from a single asset", () => {
    const image = {
      asset: { url: original },
      displayCrops: {
        wide: { left: 0.1, top: 0, right: 0.1, bottom: 0 },
        portrait: { left: 0.3, top: 0, right: 0.3, bottom: 0 },
      },
    };
    expect(tourImageUrl(image, "wide")).toContain("rect=240%2C0%2C1920%2C1200");
    expect(tourImageUrl(image, "portrait")).toContain("rect=720%2C0%2C960%2C1200");
  });

  it("keeps old images and invalid crops unchanged", () => {
    expect(tourImageUrl({ asset: { url: original } }, "wide")).toBe(original);
    expect(
      tourImageUrl(
        { url: "legacy.jpg", displayCrops: { wide: { left: 0, top: 0, right: 0, bottom: 0 } } },
        "wide",
      ),
    ).toBe("legacy.jpg");
    expect(
      tourImageUrl(
        { url: original, displayCrops: { wide: { left: 0.8, top: 0, right: 0.8, bottom: 0 } } },
        "wide",
      ),
    ).toBe(original);
  });

  it("treats a missing Sanity asset or url (null) like an absent value", () => {
    const crop = { wide: { left: 0.1, top: 0, right: 0.1, bottom: 0 } };
    expect(tourImageUrl({ asset: null, displayCrops: crop }, "wide")).toBeUndefined();
    expect(tourImageUrl({ url: null, displayCrops: null }, "wide")).toBeUndefined();
    expect(tourImageUrl({ asset: { url: null }, displayCrops: crop }, "wide")).toBeUndefined();
    expect(tourImageUrl({ url: null, asset: { url: original } }, "wide")).toBe(original);
  });

  it("reads the crop sides before the URL, like the original implementation", () => {
    const read: string[] = [];
    const crop = Object.fromEntries(["left", "top", "right", "bottom"].map((side) => [side, 0]));
    const tracked = new Proxy(crop, {
      get(target, side) {
        if (typeof side === "string") read.push(side);
        const value: unknown = Reflect.get(target, side);
        return value;
      },
    });
    expect(
      tourImageUrl(
        { url: "https://image.example.invalid/a.jpg", displayCrops: { wide: tracked } },
        "wide",
      ),
    ).toBe("https://image.example.invalid/a.jpg");
    expect(read).toEqual(["left", "top", "right", "bottom"]);
    const failing = new Proxy(crop, {
      get() {
        throw new Error("Unreadable crop");
      },
    });
    expect(() =>
      tourImageUrl(
        { url: "https://cdn.sanity.io/a-10x10.jpg", displayCrops: { wide: failing } },
        "wide",
      ),
    ).toThrow("Unreadable crop");
  });

  it("returns the source for an unusable crop without reading the URL, like the original", () => {
    let reads = 0;
    const source = {
      toString() {
        reads += 1;
        return "https://cdn.sanity.io/images/a-10x10.jpg";
      },
    } as unknown as string;
    const crop = { left: 1, top: 0, right: 0, bottom: 0 };
    expect(tourImageUrl({ url: source, displayCrops: { wide: crop } }, "wide")).toBe(source);
    expect(reads).toBe(0);
  });
});
