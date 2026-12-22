/**
 * One-off, before a customer can have a second website: gives deployments,
 * periods and auto-renewals saved before slots existed slot 0 (the app
 * already reads a missing slot as 0), and drops the old indexes that
 * allowed only one deployment or auto-renewal per user and product. The
 * new ones, per user, product and slot, are made by the app at start. Safe
 * to run more than once; never runs by itself.
 *
 * Dry run (counts only):
 *   production:  node dist/scripts/migrateWebsiteSlots.js
 *   development: npx tsx --env-file=.env src/scripts/migrateWebsiteSlots.ts
 * Write the changes: add --apply.
 */
import mongoose from "mongoose";
import { connectDatabase } from "../database/database";
import { env } from "../environment/env";
import { AutoRenewalModel } from "../models/autoRenewal/autoRenewal.model";
import { DeploymentModel } from "../models/deployment/deployment.model";
import { UserProductPeriodModel } from "../models/userProductPeriod/userProductPeriod.model";

/** The one-per-user-and-product index both collections had. */
const OLD_INDEX = "userId_1_productId_1";

const collections: { label: string; collection: mongoose.Collection }[] = [
  { label: "deployments", collection: DeploymentModel.collection },
  { label: "periods", collection: UserProductPeriodModel.collection },
  { label: "auto-renewals", collection: AutoRenewalModel.collection },
];

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  await connectDatabase(env.mongodbUrl, env.build);
  console.log(apply ? "Applying:" : "Dry run (add --apply to write):");

  for (const { label, collection } of collections) {
    const filter = { slot: { $exists: false } };
    const count = await collection.countDocuments(filter);
    if (apply && count > 0) {
      const result = await collection.updateMany(filter, { $set: { slot: 0 } });
      console.log(
        `  ${label} without a slot: ${result.modifiedCount} set to 0`,
      );
    } else {
      console.log(`  ${label} without a slot: ${count}`);
    }
  }

  for (const { label, collection } of collections) {
    const indexes = await collection.indexes();
    if (!indexes.some((index) => index.name === OLD_INDEX)) continue;
    if (apply) {
      await collection.dropIndex(OLD_INDEX);
      console.log(`  ${label}: dropped index ${OLD_INDEX}`);
    } else {
      console.log(`  ${label}: would drop index ${OLD_INDEX}`);
    }
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => void mongoose.disconnect());
