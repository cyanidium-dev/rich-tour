// Builds the five page documents from the texts and photos the site shows as its own content
// (the widgets' model/content.ts), so Sanity starts with exactly what visitors see now.

/** A photo of the site's own content, as the image loader hands it to the script. */
export type LocalImage = { localFile: string };

export type PageSources = {
  homeHero: unknown;
  tours: unknown;
  benefits: { stats: readonly { value: string; label: string }[] } & Record<string, unknown>;
  smartTours: unknown;
  reviews: unknown;
  corporateService: unknown;
  aboutHero: unknown;
  mission: unknown;
  team: unknown;
  contactsHero: unknown;
  gallery: unknown;
  corporateHero: unknown;
  offers: unknown;
  cta: unknown;
  newHorizons: unknown;
};

/** A document value: texts as strings, photos still local files until their assets are known. */
export type DraftValue = string | LocalImage | DraftValue[] | { [key: string]: DraftValue };
export type PageDocument = { _id: string; _type: string } & { [key: string]: DraftValue };

/** An error with a message written by this script: it holds no response text and no settings. */
export class MigrationError extends Error {
  override name = "MigrationError";
}

/**
 * What the script prints when it fails. Its own messages are printed as they are. Other errors
 * (the Sanity SDK, the file system) are reduced to their name, HTTP status and error code: an SDK
 * message is built from the response body and may repeat what the request sent.
 */
export function migrationFailure(error: unknown): string {
  if (error instanceof MigrationError) return error.message;
  if (!(error instanceof Error)) return "unknown error";
  const details: string[] = [];
  const statusCode = "statusCode" in error ? error.statusCode : undefined;
  const code = "code" in error ? error.code : undefined;
  if (typeof statusCode === "number" && Number.isInteger(statusCode)) {
    details.push(`HTTP ${String(statusCode)}`);
  }
  if (typeof code === "string" && /^[A-Z][A-Z0-9_]{0,63}$/.test(code)) details.push(code);
  const name = /^[A-Za-z]\w{0,63}$/.test(error.name) ? error.name : "Error";
  return details.length ? `${name} (${details.join(", ")})` : name;
}

export const pageTypes = [
  "homePage",
  "aboutPage",
  "contactsPage",
  "corporatePage",
  "stepPage",
] as const;

export function isLocalImage(value: unknown): value is LocalImage {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.keys(value).length === 1 &&
    "localFile" in value &&
    typeof value.localFile === "string" &&
    value.localFile.endsWith(".webp")
  );
}

/**
 * Copies a content value, keeping texts, photos, objects and arrays. Anything else, an empty text
 * or an unknown photo stops the migration before it writes anything.
 */
function draft(value: unknown, path: string, toImage: (value: unknown) => LocalImage | undefined) {
  const image = toImage(value);
  if (image) return image;
  if (typeof value === "string") {
    if (!value.trim()) throw new MigrationError(`Empty text at ${path}`);
    // A photo imported without the image loader arrives as its path and must not become a text.
    if (/\.webp$/i.test(value))
      throw new MigrationError(`Photo without the image loader at ${path}`);
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item: unknown, index): DraftValue =>
      draft(item, `${path}[${index}]`, toImage),
    );
  }
  if (typeof value === "object" && value !== null) {
    const result: { [key: string]: DraftValue } = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = draft(item, `${path}.${key}`, toImage);
    }
    return result;
  }
  throw new MigrationError(`Unexpected value at ${path}`);
}

export function pageDocuments(
  sources: PageSources,
  toImage: (value: unknown) => LocalImage | undefined = (value) =>
    isLocalImage(value) ? value : undefined,
): PageDocument[] {
  const copy = (value: unknown, path: string) => draft(value, path, toImage);
  const { stats, ...others } = sources.benefits;
  const benefits = copy(others, "homePage.benefits");
  if (typeof benefits !== "object" || Array.isArray(benefits) || isLocalImage(benefits)) {
    throw new MigrationError("Unexpected value at homePage.benefits");
  }
  return [
    {
      _id: "homePage",
      _type: "homePage",
      hero: copy(sources.homeHero, "homePage.hero"),
      tours: copy(sources.tours, "homePage.tours"),
      benefits: {
        ...benefits,
        // Sanity array items need a key and a type.
        stats: stats.map(({ value, label }, index) => ({
          _key: `stat${index + 1}`,
          _type: "stat",
          value: copy(value, `homePage.benefits.stats[${index}].value`),
          label: copy(label, `homePage.benefits.stats[${index}].label`),
        })),
      },
      smartTours: copy(sources.smartTours, "homePage.smartTours"),
      reviews: copy(sources.reviews, "homePage.reviews"),
      corporateService: copy(sources.corporateService, "homePage.corporateService"),
    },
    {
      _id: "aboutPage",
      _type: "aboutPage",
      hero: copy(sources.aboutHero, "aboutPage.hero"),
      mission: copy(sources.mission, "aboutPage.mission"),
      team: copy(sources.team, "aboutPage.team"),
    },
    {
      _id: "contactsPage",
      _type: "contactsPage",
      hero: copy(sources.contactsHero, "contactsPage.hero"),
      gallery: copy(sources.gallery, "contactsPage.gallery"),
    },
    {
      _id: "corporatePage",
      _type: "corporatePage",
      hero: copy(sources.corporateHero, "corporatePage.hero"),
      offers: copy(sources.offers, "corporatePage.offers"),
    },
    {
      _id: "stepPage",
      _type: "stepPage",
      cta: copy(sources.cta, "stepPage.cta"),
      newHorizons: copy(sources.newHorizons, "stepPage.newHorizons"),
    },
  ];
}

/** Every leaf path of the documents with its kind: "text" or "image". */
export function documentShape(documents: PageDocument[]): Record<string, "text" | "image"> {
  const shape: Record<string, "text" | "image"> = {};
  const visit = (value: DraftValue, path: string) => {
    if (typeof value === "string") {
      shape[path] = "text";
    } else if (isLocalImage(value)) {
      shape[path] = "image";
    } else if (Array.isArray(value)) {
      value.forEach((item) => visit(item, `${path}[]`));
    } else {
      for (const [key, item] of Object.entries(value)) {
        // System fields (_id, _type, _key) are not content.
        if (!key.startsWith("_")) visit(item, `${path}.${key}`);
      }
    }
  };
  for (const document of documents) {
    for (const [key, value] of Object.entries(document)) {
      if (!key.startsWith("_")) visit(value, `${document._type}.${key}`);
    }
  }
  return shape;
}

/** The distinct local photos in document order. */
export function localImages(documents: PageDocument[]): string[] {
  const files: string[] = [];
  const visit = (value: DraftValue) => {
    if (typeof value === "string") return;
    if (isLocalImage(value)) {
      if (!files.includes(value.localFile)) files.push(value.localFile);
    } else if (Array.isArray(value)) value.forEach(visit);
    else Object.values(value).forEach(visit);
  };
  documents.forEach((document) => visit(document));
  return files;
}

export type SanityValue =
  | string
  | SanityValue[]
  | { [key: string]: SanityValue }
  | { _type: "image"; asset: { _type: "reference"; _ref: string } };

/** Replaces every local photo with a reference to its uploaded asset. */
export function withAssets(
  documents: PageDocument[],
  assets: ReadonlyMap<string, string>,
): { [key: string]: SanityValue }[] {
  const resolve = (value: DraftValue): SanityValue => {
    if (typeof value === "string") return value;
    if (isLocalImage(value)) {
      const ref = assets.get(value.localFile);
      if (!ref) throw new MigrationError(`No asset for ${value.localFile}`);
      return { _type: "image", asset: { _type: "reference", _ref: ref } };
    }
    if (Array.isArray(value)) return value.map(resolve);
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item)]));
  };
  return documents.map((document) => {
    const result = resolve(document);
    if (typeof result !== "object" || Array.isArray(result))
      throw new MigrationError("Invalid document");
    return result;
  });
}

/** The apply flag names the number of documents it creates: --confirm-create-5. */
export function confirmedCount(args: readonly string[]): number | undefined {
  const flags = args.filter((arg) => arg.startsWith("--confirm-create-"));
  if (flags.length > 1) throw new MigrationError("Pass the confirmation flag once");
  const [flag] = flags;
  if (flag === undefined) return undefined;
  const count = flag.slice("--confirm-create-".length);
  if (!/^[1-9]\d*$/.test(count)) throw new MigrationError("Invalid confirmation flag");
  return Number(count);
}

/** Existing published documents or drafts with the page IDs; the migration never replaces them. */
export function pageIds(): string[] {
  return pageTypes.flatMap((type) => [type, `drafts.${type}`]);
}
