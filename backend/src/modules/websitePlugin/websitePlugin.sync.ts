import type { HydratedDocument, Types } from "mongoose";
import { readPluginFile } from "../../buckets/pluginBucket";
import type { SitePluginDto } from "../../dto/websitePlugin.dto";
import { logger } from "../../logger/logger";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { ProductModel } from "../../models/product/product.model";
import type { WebsitePluginInterface } from "../../models/websitePlugin/websitePlugin.interface";
import { WebsitePluginModel } from "../../models/websitePlugin/websitePlugin.model";
import type { WebsitePluginStateItem } from "../../models/websitePluginState/websitePluginState.interface";
import { WebsitePluginStateModel } from "../../models/websitePluginState/websitePluginState.model";
import { slotOf } from "../../utils/slot";
import { deploymentService } from "../deployment/deployment.service";
import { InstaticRefusal, type InstaticSite } from "../siteSetup/instaticSite";
import { isOlder } from "./pluginVersion";

const SOURCE = "modules/websitePlugin/websitePlugin.sync.ts";
/** Websites changed at the same time. */
const WORKERS = 3;

type PluginDoc = HydratedDocument<WebsitePluginInterface>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The website said no, and would again: trying once more is no use. */
function isFinal(error: unknown): error is InstaticRefusal {
  return error instanceof InstaticRefusal && error.code !== "busy";
}

/** Installs our version, leaving a plugin that was off, off. */
export async function installOn(
  site: InstaticSite,
  plugin: PluginDoc,
  before: Pick<SitePluginDto, "enabled"> | undefined,
): Promise<void> {
  const zip = await readPluginFile(plugin.file.fileId);
  await site.installPlugin(zip, [...plugin.permissions]);
  // Instatic turns a plugin on whenever it is updated.
  if (before && !before.enabled) {
    await site.setPluginEnabled(plugin.key, false);
  }
}

async function removeFrom(site: InstaticSite, key: string): Promise<void> {
  try {
    await site.removePlugin(key);
  } catch (error) {
    if (!isFinal(error)) throw error;
    if (error.code === "unknown-plugin") return;
    // Its own cleanup failed; it has to go all the same.
    await site.removePlugin(key, true);
  }
}

/**
 * Brings one plugin on one website in step with the catalog: gone when
 * deleted, off while inactive and on again after, updated once rolled out.
 * Changes `item` as it goes; false when the plugin is no longer there.
 */
async function follow(
  site: InstaticSite,
  plugin: PluginDoc,
  found: SitePluginDto,
  item: WebsitePluginStateItem,
): Promise<boolean> {
  if (plugin.deletedAt) {
    await removeFrom(site, plugin.key);
    return false;
  }
  if (!plugin.isActive) {
    if (found.enabled) {
      // Noted first: if the answer is lost, it still goes on again later.
      item.paused = true;
      await site.setPluginEnabled(plugin.key, false);
    }
    return true;
  }
  if (plugin.rolledOut && isOlder(found.version, plugin.version)) {
    await installOn(site, plugin, found);
  }
  if (item.paused) {
    if (!found.enabled) await site.setPluginEnabled(plugin.key, true);
    item.paused = false;
  }
  return true;
}

/**
 * Carries catalog changes (inactive, active, deleted, rolled out) to every
 * website that has the plugin. A website that is off or does not answer
 * gets them at a later sweep.
 */
export class WebsitePluginSync {
  private running: Promise<void> | null = null;
  private again = false;

  /** Starts now, or once more after the pass in progress. Never throws. */
  soon(): void {
    void this.settled(true);
  }

  /** Resolves when nothing is in progress; starts a pass when asked to. */
  settled(start = false): Promise<void> {
    if (this.running) {
      this.again ||= start;
      return this.running;
    }
    if (!start) return Promise.resolve();
    this.running = (async () => {
      do {
        this.again = false;
        try {
          await this.pass();
        } catch (error) {
          logger.error(
            `Plugin changes could not be carried out: ${messageOf(error)}`,
            SOURCE,
            "soon",
          );
        }
      } while (this.again);
    })().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /** Running websites that have not followed a change made at `since`. */
  async behind(since: Date) {
    const products = await ProductModel.find({
      "deployment.siteSetup": "instatic",
    })
      .select("_id")
      .exec();
    const [websites, done] = await Promise.all([
      DeploymentModel.find({
        productId: { $in: products.map(({ _id }) => _id) },
        state: "running",
        dokploy: { $ne: null },
      })
        .select("userId productId slot")
        .exec(),
      WebsitePluginStateModel.find({ syncedAt: { $gte: since } })
        .select("deploymentId")
        .exec(),
    ]);
    const doneIds = new Set(done.map((state) => String(state.deploymentId)));
    return websites.filter(({ id }) => !doneIds.has(id as string));
  }

  private async pass(): Promise<void> {
    const last = await WebsitePluginModel.findOne({ changedAt: { $ne: null } })
      .sort({ changedAt: -1 })
      .exec();
    if (!last?.changedAt) return;
    const queue = await this.behind(last.changedAt);
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const website = next;
        try {
          const { site } = await deploymentService.websiteSite(
            String(website.userId),
            String(website.productId),
            slotOf(website.slot),
          );
          await this.syncSite(website._id, site);
        } catch (error) {
          logger.warn(
            `Deployment ${website.id}: plugin changes wait for the next try: ${messageOf(error)}`,
            SOURCE,
            "pass",
          );
        }
      }
    };
    await Promise.all(Array.from({ length: WORKERS }, worker));
  }

  private async syncSite(
    deploymentId: Types.ObjectId,
    site: InstaticSite,
  ): Promise<void> {
    // Before reading the catalog, so a change made meanwhile is not missed.
    const startedAt = new Date();
    const catalog = new Map(
      (await WebsitePluginModel.find().exec()).map((item) => [item.key, item]),
    );
    const state = await WebsitePluginStateModel.findOne({
      deploymentId,
    }).exec();
    const known = new Map(state?.items.map((item) => [item.key, item]));

    let found: SitePluginDto[];
    try {
      found = await site.plugins();
    } catch (error) {
      // An image too old for plugins has none.
      if (!isFinal(error) || error.code !== "unsupported") throw error;
      found = [];
    }
    const items: WebsitePluginStateItem[] = found
      .filter(({ key }) => catalog.has(key))
      .map(({ key }) => ({
        key,
        paused: known.get(key)?.paused ?? false,
        problem: null,
      }));

    const gone = new Set<string>();
    let finished = false;
    try {
      for (const item of items) {
        const plugin = catalog.get(item.key)!;
        const onSite = found.find(({ key }) => key === item.key)!;
        try {
          if (!(await follow(site, plugin, onSite, item))) gone.add(item.key);
        } catch (error) {
          if (!isFinal(error)) throw error;
          item.problem = error.message;
          logger.warn(
            `Deployment ${String(deploymentId)}: ${item.key} could not follow the catalog: ${error.message}`,
            SOURCE,
            "syncSite",
          );
        }
      }
      finished = true;
    } finally {
      // What was paused must be known even when the rest failed.
      await WebsitePluginStateModel.updateOne(
        { deploymentId },
        {
          $set: {
            items: items.filter(({ key }) => !gone.has(key)),
            ...(finished ? { syncedAt: startedAt } : {}),
          },
        },
        { upsert: true },
      ).exec();
    }
  }
}

export const websitePluginSync = new WebsitePluginSync();
