/**
 * One-off: says of every template category saved before kinds existed
 * whether it is a style or a line of business. The names below become
 * styles, the rest lines of business. Categories that already have a kind
 * are left alone, so it is safe to run more than once; it never runs by
 * itself.
 *
 * Dry run (counts only):
 *   production:  node dist/scripts/migrateCategoryKinds.js
 *   development: npx tsx --env-file=.env src/scripts/migrateCategoryKinds.ts
 * Write the changes: add --apply.
 */
import mongoose from "mongoose";
import { connectDatabase } from "../database/database";
import { env } from "../environment/env";
import { TemplateCategoryModel } from "../models/templateCategory/templateCategory.model";

const STYLES = [
  "Modern",
  "Minimalist",
  "Elegant",
  "Luxury",
  "Playful",
  "Bold",
  "Classic",
  "Vintage",
  "Traditional",
  "Dark",
  "Colorful",
  "Natural",
  "Industrial",
];

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  await connectDatabase(env.mongodbUrl, env.build);
  console.log(apply ? "Applying:" : "Dry run (add --apply to write):");
  const { collection } = TemplateCategoryModel;
  const missing = { $exists: false };
  for (const { kind, name } of [
    { kind: "style", name: { $in: STYLES } },
    { kind: "business", name: { $nin: STYLES } },
  ]) {
    const filter = { kind: missing, name };
    const count = apply
      ? (await collection.updateMany(filter, { $set: { kind } })).modifiedCount
      : await collection.countDocuments(filter);
    console.log(`  ${kind}: ${count}${apply ? " updated" : ""}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
