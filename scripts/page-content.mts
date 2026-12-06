/// <reference types="next/image-types/global" />
// Moves the texts and photos of the site pages into Sanity (stage 5Г).
//
// plan (reads only):
//   node --env-file=.env.local --import ./scripts/lib/image-loader.mts scripts/page-content.mts plan
// apply (creates the five page documents once, after a backup):
//   node --env-file=.env.local --import ./scripts/lib/image-loader.mts scripts/page-content.mts apply --confirm-create-5
//
// The documents are built from the same model/content.ts modules the site shows while a document
// or field is missing. apply refuses to run when any page document or draft already exists, writes
// the state before the change and the documents to C:\Projects\Rich tour\backups\stage-5g\<time>\,
// uploads the photos (Sanity keeps one asset per file content) and creates all documents in one
// transaction. To undo, delete the five documents; the backup lists them and their assets.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@sanity/client";

import { benefitsFallback } from "../src/widgets/company-benefits/model/content.ts";
import { heroFallback as aboutHero } from "../src/widgets/company-intro/model/content.ts";
import { missionFallback } from "../src/widgets/company-mission/model/content.ts";
import { galleryFallback } from "../src/widgets/contacts-info/model/content.ts";
import { heroFallback as contactsHero } from "../src/widgets/contacts-intro/model/content.ts";
import { heroFallback as corporateHero } from "../src/widgets/corporate-intro/model/content.ts";
import { offersFallback } from "../src/widgets/corporate-offers/model/content.ts";
import { corporateServiceFallback } from "../src/widgets/corporate-service/model/content.ts";
import { reviewsFallback } from "../src/widgets/review-highlights/model/content.ts";
import { smartToursFallback } from "../src/widgets/smart-tours/model/content.ts";
import { ctaFallback, newHorizonsFallback } from "../src/widgets/step-guide/model/content.ts";
import { teamFallback } from "../src/widgets/team/model/content.ts";
import { toursFallback } from "../src/widgets/tour-categories/model/content.ts";
import { heroFallback as homeHero } from "../src/widgets/tour-search-hero/model/content.ts";
import {
  confirmedCount,
  localImages,
  MigrationError,
  migrationFailure,
  pageDocuments,
  pageIds,
  withAssets,
} from "./lib/page-content.mts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backupRoot = path.resolve(root, "../../backups/stage-5g");

async function main() {
  const [mode, ...flags] = process.argv.slice(2);
  if (mode !== "plan" && mode !== "apply") throw new MigrationError("Mode must be plan or apply");
  const confirmed = confirmedCount(flags);
  if (mode === "plan" && (confirmed !== undefined || flags.length)) {
    throw new MigrationError("plan takes no flags");
  }
  if (mode === "apply" && (confirmed === undefined || flags.length !== 1)) {
    throw new MigrationError("apply needs only --confirm-create-<count>");
  }

  const projectId = process.env.SANITY_PROJECT_ID;
  const token = process.env.SANITY_API_TOKEN;
  const dataset = process.env.SANITY_DATASET || "production";
  if (!projectId || !token || dataset !== "production") {
    throw new MigrationError("Invalid content dataset configuration");
  }
  const client = createClient({
    projectId,
    dataset,
    token,
    apiVersion: process.env.SANITY_API_VERSION || "2025-04-26",
    useCdn: false,
    perspective: "raw",
  });

  const documents = pageDocuments({
    homeHero,
    tours: toursFallback,
    benefits: benefitsFallback,
    smartTours: smartToursFallback,
    reviews: reviewsFallback,
    corporateService: corporateServiceFallback,
    aboutHero,
    mission: missionFallback,
    team: teamFallback,
    contactsHero,
    gallery: galleryFallback,
    corporateHero,
    offers: offersFallback,
    cta: ctaFallback,
    newHorizons: newHorizonsFallback,
  });
  const files = await Promise.all(
    localImages(documents).map(async (file) => {
      const content = await readFile(file);
      return {
        file,
        name: path.relative(root, file).split(path.sep).join("/"),
        bytes: content.length,
        sha1: createHash("sha1").update(content).digest("hex"),
        content,
      };
    }),
  );
  const ids = pageIds();
  const readExisting = () =>
    client.fetch<{ _id: string; _type: string; _rev: string; _updatedAt: string }[]>(
      "*[_id in $ids]{_id, _type, _rev, _updatedAt}",
      { ids },
    );
  const existing = await readExisting();
  const uploaded = await client.fetch<{ _id: string; sha1hash: string }[]>(
    '*[_type == "sanity.imageAsset" && sha1hash in $hashes]{_id, sha1hash}',
    { hashes: files.map(({ sha1 }) => sha1) },
  );
  const report = {
    mode,
    projectId,
    dataset,
    documents: documents.map(({ _id }) => _id),
    existing,
    photos: files.map(({ name, bytes, sha1 }) => ({
      name,
      bytes,
      sha1,
      uploaded: uploaded.some((asset) => asset.sha1hash === sha1),
    })),
    totalBytes: files.reduce((sum, { bytes }) => sum + bytes, 0),
  };
  console.log(JSON.stringify(report, null, 2));
  if (mode === "plan") return;

  if (confirmed !== documents.length) {
    throw new MigrationError(`Confirmation must name ${documents.length} documents`);
  }
  if (existing.length)
    throw new MigrationError("Page documents already exist; nothing was written");

  const directory = path.join(backupRoot, new Date().toISOString().replace(/[:.]/g, "-"));
  await mkdir(directory, { recursive: true });
  const save = (name: string, value: unknown) =>
    writeFile(path.join(directory, name), JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
  await save("before.json", { query: "*[_id in $ids]", ids, existing, uploaded });
  await save("documents.json", documents);
  console.log(JSON.stringify({ backup: directory }));

  const assets = new Map<string, string>();
  for (const { file, name, content } of files) {
    const asset = await client.assets.upload("image", content, {
      filename: path.basename(file),
      source: { name: "rich-tour-page-content", id: name },
    });
    assets.set(file, asset._id);
  }
  await save(
    "assets.json",
    files.map(({ file, name, sha1 }) => ({ name, sha1, assetId: assets.get(file) })),
  );

  // Checked again right before the write: create fails if a document appeared meanwhile.
  if ((await readExisting()).length)
    throw new MigrationError("Page documents appeared; nothing was created");
  const transaction = client.transaction();
  for (const document of withAssets(documents, assets)) {
    const { _id, _type } = document;
    if (typeof _id !== "string" || typeof _type !== "string")
      throw new MigrationError("Invalid document");
    transaction.create({ ...document, _id, _type });
  }
  const result = await transaction.commit({ visibility: "sync" });
  await save("result.json", {
    transactionId: result.transactionId,
    documents: documents.map(({ _id }) => _id),
  });

  const created = await readExisting();
  const published = created.map(({ _id }) => _id).sort();
  if (
    published.join() !==
    documents
      .map(({ _id }) => _id)
      .sort()
      .join()
  ) {
    throw new MigrationError("Created documents do not match the plan");
  }
  console.log(JSON.stringify({ created: published, assets: assets.size }));
}

main().catch((error: unknown) => {
  // Only the script's own messages and the kind of other errors: the configuration, the token and
  // response bodies never reach the output.
  console.error("Page content migration failed:", migrationFailure(error));
  process.exitCode = 1;
});
