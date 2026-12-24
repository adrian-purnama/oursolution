import type { HydratedDocument, Types } from "mongoose";
import { deletePluginFile, uploadPluginFile } from "../../buckets/pluginBucket";
import {
  deletePublicFile,
  publicFileUrl,
  updatePublicFile,
} from "../../buckets/publicBucket";
import type {
  PluginCheckOutDto,
  PluginManifestDto,
  PluginSettingsDto,
  PluginSettingValue,
  SitePluginDto,
  SitePluginItemOutDto,
  SitePluginsOutDto,
  UpdatePluginInDto,
  WebsitePluginOutDto,
} from "../../dto/websitePlugin.dto";
import { logger } from "../../logger/logger";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import type { WebsitePluginInterface } from "../../models/websitePlugin/websitePlugin.interface";
import { WebsitePluginModel } from "../../models/websitePlugin/websitePlugin.model";
import { WebsitePluginStateModel } from "../../models/websitePluginState/websitePluginState.model";
import { normalizeImage } from "../../utils/image";
import { type Slot, slotFilter } from "../../utils/slot";
import { UserError, userErrorStatus } from "../../utils/userError";
import { parsePluginZip } from "../../validation/websitePlugin";
import {
  deploymentService,
  type DeploymentView,
} from "../deployment/deployment.service";
import { InstaticRefusal, type InstaticSite } from "../siteSetup/instaticSite";
import { isOlder } from "./pluginVersion";
import { installOn, websitePluginSync } from "./websitePlugin.sync";

const SOURCE = "modules/websitePlugin/websitePlugin.service.ts";

type PluginDoc = HydratedDocument<WebsitePluginInterface>;

/** One customer's website, and who is asking about it. */
export interface SiteRef {
  view: DeploymentView;
  userId: string;
  productId: string;
  slot: Slot;
}

function samePermissions(left: string[], right: string[]): boolean {
  const wanted = new Set(right);
  return (
    new Set(left).size === wanted.size && left.every((item) => wanted.has(item))
  );
}

/** What went wrong at the website, in words for who asked. */
function siteError(error: unknown, view: DeploymentView): unknown {
  if (error instanceof UserError) return error;
  if (error instanceof InstaticRefusal) {
    if (error.code === "unsupported") {
      return new UserError(
        view === "customer"
          ? "Your website needs an update before it can have plugins. Redeploy it under Settings, then try again"
          : "This website runs an Instatic version without plugin control. Update it, then try again",
        409,
      );
    }
    return new UserError(error.message, error.status === 404 ? 404 : 409);
  }
  return view === "customer"
    ? new UserError(
        "Your website did not answer. Try again in a few minutes",
        409,
      )
    : error;
}

/**
 * Everything the website has, and everything active it could have. A
 * customer is not shown a private one that is not `assigned` to it.
 */
function itemsOf(
  catalog: PluginDoc[],
  found: SitePluginDto[],
  view: DeploymentView,
  assigned: ReadonlySet<string>,
): SitePluginItemOutDto[] {
  const byKey = new Map(found.map((item) => [item.key, item]));
  const offered = catalog
    .filter(
      ({ id, key, isActive, isPrivate }) =>
        byKey.has(key) ||
        (isActive && (view === "admin" || !isPrivate || assigned.has(id))),
    )
    .map((plugin): SitePluginItemOutDto => {
      const onSite = byKey.get(plugin.key);
      byKey.delete(plugin.key);
      return {
        key: plugin.key,
        id: plugin.id as string,
        name: plugin.name,
        description: plugin.description,
        imageUrl: publicFileUrl(plugin.image),
        latestVersion: plugin.version,
        hasSettings: plugin.hasSettings,
        available: plugin.isActive,
        ...(view === "admin" && plugin.isPrivate
          ? { assigned: assigned.has(plugin.id) }
          : {}),
        installed: onSite
          ? {
              version: onSite.version,
              enabled: onSite.enabled,
              problem: onSite.problem,
            }
          : null,
      };
    });
  const others = [...byKey.values()].map(
    ({ key, name, ...installed }): SitePluginItemOutDto => ({
      key,
      id: null,
      name,
      description: "",
      imageUrl: null,
      latestVersion: null,
      hasSettings: true,
      available: true,
      installed,
    }),
  );
  return [...offered, ...others];
}

/**
 * The plugins we offer (Admin, Websites, Plugins), and putting them on
 * websites. What a website has is always asked of the website: its
 * customer can turn plugins on and off there too.
 */
export class WebsitePluginService {
  // ---------------------------------------------------------------- catalog

  private catalog(): Promise<PluginDoc[]> {
    return WebsitePluginModel.find({ deletedAt: null })
      .collation({ locale: "en", strength: 2 })
      .sort({ name: 1 })
      .exec();
  }

  private async get(id: string): Promise<PluginDoc> {
    const plugin = await WebsitePluginModel.findOne({
      _id: id,
      deletedAt: null,
    }).exec();
    if (!plugin) throw new UserError("Plugin not found", 404);
    return plugin;
  }

  private async toOut(plugin: PluginDoc): Promise<WebsitePluginOutDto> {
    const [websites, failed, waiting] = await Promise.all([
      WebsitePluginStateModel.countDocuments({
        "items.key": plugin.key,
      }).exec(),
      WebsitePluginStateModel.countDocuments({
        items: { $elemMatch: { key: plugin.key, problem: { $ne: null } } },
      }).exec(),
      plugin.changedAt ? websitePluginSync.behind(plugin.changedAt) : [],
    ]);
    return {
      id: plugin.id as string,
      key: plugin.key,
      name: plugin.name,
      description: plugin.description,
      version: plugin.version,
      permissions: [...plugin.permissions],
      hosts: [...plugin.hosts],
      hasSettings: plugin.hasSettings,
      imageUrl: publicFileUrl(plugin.image),
      isActive: plugin.isActive,
      isPrivate: plugin.isPrivate,
      rolledOut: plugin.rolledOut,
      sizeBytes: plugin.file.sizeBytes,
      websites,
      waiting: waiting.length,
      failed,
    };
  }

  async list(): Promise<WebsitePluginOutDto[]> {
    const plugins = await this.catalog();
    return Promise.all(plugins.map((plugin) => this.toOut(plugin)));
  }

  /** What a ZIP is and asks for, before it is kept. */
  async check(zip: Buffer): Promise<PluginCheckOutDto> {
    const { manifest, current } = await this.read(zip);
    return {
      ...manifest,
      name: current?.name ?? manifest.name,
      currentVersion: current?.version ?? null,
    };
  }

  /**
   * Keeps a plugin, or its new version, with the permissions approved. A
   * new version keeps our name, text and image, and goes on websites that
   * have an older one only when it is rolled out.
   */
  async upload(
    zip: Buffer,
    filename: string,
    approved: string[],
  ): Promise<WebsitePluginOutDto> {
    const { manifest, current } = await this.read(zip);
    if (!samePermissions(approved, manifest.permissions)) {
      throw new UserError(
        "This ZIP asks for other permissions than you approved. Choose it again",
        409,
      );
    }
    const { key, name, description, ...rest } = manifest;
    const { id: fileId } = await uploadPluginFile({
      buffer: zip,
      filename,
      key,
    });
    let before: PluginDoc | null;
    try {
      before = await WebsitePluginModel.findOneAndUpdate(
        { key },
        {
          $set: {
            ...rest,
            file: { fileId, name: filename, sizeBytes: zip.length },
            ...(current
              ? current.version === rest.version
                ? {}
                : { rolledOut: false }
              : // New, or deleted before: starts over.
                {
                  name,
                  description,
                  image: null,
                  isActive: true,
                  isPrivate: false,
                  rolledOut: true,
                  deletedAt: null,
                }),
          },
        },
        { upsert: true, returnDocument: "before" },
      ).exec();
    } catch (error) {
      await deletePluginFile(fileId);
      throw error;
    }
    if (before) await deletePluginFile(before.file.fileId);
    const saved = await WebsitePluginModel.findOne({ key }).exec();
    if (!saved) throw new UserError("Plugin not found", 404);
    return this.toOut(saved);
  }

  /**
   * Rewords it, or makes it active or not. Inactive, it is turned off on
   * every website and cannot be added; active again, it goes back on where
   * it was on. Private, it stays on the websites that have it.
   */
  async update(
    id: string,
    patch: UpdatePluginInDto,
  ): Promise<WebsitePluginOutDto> {
    const plugin = await this.get(id);
    const switched =
      patch.isActive !== undefined && patch.isActive !== plugin.isActive;
    plugin.set({ ...patch, ...(switched ? { changedAt: new Date() } : {}) });
    await plugin.save();
    if (switched) websitePluginSync.soon();
    return this.toOut(plugin);
  }

  /** Updates every website that has an older version. */
  async rollOut(id: string): Promise<WebsitePluginOutDto> {
    const plugin = await this.get(id);
    plugin.set({ rolledOut: true, changedAt: new Date() });
    await plugin.save();
    websitePluginSync.soon();
    return this.toOut(plugin);
  }

  async setImage(id: string, buffer: Buffer): Promise<WebsitePluginOutDto> {
    const plugin = await this.get(id);
    const image = await normalizeImage(buffer);
    await updatePublicFile({
      buffer: image.buffer,
      filename: `plugin-${plugin.id}.png`,
      contentType: image.contentType,
      metadata: { kind: "pluginImage", pluginId: plugin.id },
      oldId: plugin.image,
      onReplace: async (newId, session) => {
        await WebsitePluginModel.updateOne(
          { _id: plugin._id },
          { $set: { image: newId } },
          { session },
        ).exec();
      },
    });
    return this.toOut(await this.get(id));
  }

  async removeImage(id: string): Promise<WebsitePluginOutDto> {
    const plugin = await this.get(id);
    const { image } = plugin;
    plugin.image = null;
    await plugin.save();
    if (image) await deletePublicFile(image);
    return this.toOut(plugin);
  }

  /** For good: out of the catalog, and off every website with its data. */
  async remove(id: string): Promise<void> {
    const plugin = await this.get(id);
    const { image } = plugin;
    const now = new Date();
    plugin.set({ deletedAt: now, changedAt: now, image: null });
    await plugin.save();
    await DeploymentModel.updateMany(
      { assignedPlugins: plugin._id },
      { $pull: { assignedPlugins: plugin._id } },
    ).exec();
    await deletePluginFile(plugin.file.fileId);
    if (image) await deletePublicFile(image);
    websitePluginSync.soon();
  }

  private async read(
    zip: Buffer,
  ): Promise<{ manifest: PluginManifestDto; current: PluginDoc | null }> {
    const manifest = parsePluginZip(zip);
    const current = await WebsitePluginModel.findOne({
      key: manifest.key,
      deletedAt: null,
    }).exec();
    // Websites refuse to go back to an older version.
    if (current && isOlder(manifest.version, current.version)) {
      throw new UserError(
        `This is version ${manifest.version}, older than the ${current.version} we have`,
        409,
      );
    }
    return { manifest, current };
  }

  // ------------------------------------------------------------ one website

  /** The private plugins one website's customer may add. */
  private async assignedTo({
    userId,
    productId,
    slot,
  }: SiteRef): Promise<ReadonlySet<string>> {
    const deployment = await DeploymentModel.findOne({
      userId,
      productId,
      ...slotFilter(slot),
    })
      .select("assignedPlugins")
      .exec();
    return new Set((deployment?.assignedPlugins ?? []).map(String));
  }

  /**
   * Admin: lets one website's customer add a private plugin, or no longer.
   * What the website already has stays.
   */
  async assign(
    { userId, productId, slot }: SiteRef,
    key: string,
    assigned: boolean,
  ): Promise<void> {
    const plugin = await WebsitePluginModel.findOne({
      key,
      deletedAt: null,
    }).exec();
    if (!plugin) throw new UserError("Plugin not found", 404);
    if (assigned && !plugin.isPrivate) {
      throw new UserError("This plugin is not private: anyone can add it", 409);
    }
    const { matchedCount } = await DeploymentModel.updateOne(
      { userId, productId, ...slotFilter(slot) },
      assigned
        ? { $addToSet: { assignedPlugins: plugin._id } }
        : { $pull: { assignedPlugins: plugin._id } },
    ).exec();
    if (matchedCount === 0) throw new UserError("Website not found", 404);
  }

  /** The catalog for one website, with what it has. */
  async onSite(ref: SiteRef): Promise<SitePluginsOutDto> {
    const [catalog, assigned] = await Promise.all([
      this.catalog(),
      this.assignedTo(ref),
    ]);
    const items = (found: SitePluginDto[]) =>
      itemsOf(catalog, found, ref.view, assigned);
    try {
      const found = await this.ask(ref, async (site, deploymentId) => {
        const plugins = await site.plugins();
        await this.remember(
          deploymentId,
          catalog
            .map(({ key }) => key)
            .filter((key) => plugins.some((item) => item.key === key)),
        );
        return plugins;
      });
      return { plugins: items(found), problem: null };
    } catch (error) {
      // A server fault's message is not for showing.
      if (!(error instanceof Error) || userErrorStatus(error) === null) {
        throw error;
      }
      return { plugins: items([]), problem: error.message };
    }
  }

  /** Installs our version, or updates the website to it. */
  async install(ref: SiteRef, pluginId: string): Promise<void> {
    const plugin = await this.get(pluginId);
    if (!plugin.isActive) {
      throw new UserError("This plugin is not available right now", 409);
    }
    const allowed =
      ref.view === "admin" ||
      !plugin.isPrivate ||
      (await this.assignedTo(ref)).has(plugin.id);
    await this.ask(ref, async (site, deploymentId) => {
      const before = (await site.plugins()).find(
        ({ key }) => key === plugin.key,
      );
      if (!allowed && !before) throw new UserError("Plugin not found", 404);
      await installOn(site, plugin, before);
      await this.remember(deploymentId, [plugin.key]);
    });
  }

  async setEnabled(ref: SiteRef, key: string, enabled: boolean): Promise<void> {
    const plugin = await WebsitePluginModel.findOne({
      key,
      deletedAt: null,
    }).exec();
    if (plugin && !plugin.isActive) {
      throw new UserError("This plugin is not available right now", 409);
    }
    await this.ask(ref, (site) => site.setPluginEnabled(key, enabled));
  }

  settings(ref: SiteRef, key: string): Promise<PluginSettingsDto> {
    return this.ask(ref, (site) => site.pluginSettings(key));
  }

  saveSettings(
    ref: SiteRef,
    key: string,
    values: Record<string, PluginSettingValue>,
  ): Promise<void> {
    return this.ask(ref, (site) => site.savePluginSettings(key, values));
  }

  /** Removes it from the website, with the data it kept there. */
  uninstall(ref: SiteRef, key: string): Promise<void> {
    return this.ask(ref, async (site, deploymentId) => {
      await site.removePlugin(key);
      await WebsitePluginStateModel.updateOne(
        { deploymentId },
        { $pull: { items: { key } } },
      ).exec();
    });
  }

  /** Notes plugins the website has that we did not know of yet. */
  private async remember(
    deploymentId: Types.ObjectId,
    keys: string[],
  ): Promise<void> {
    if (keys.length === 0) return;
    await WebsitePluginStateModel.updateOne(
      { deploymentId },
      { $setOnInsert: { items: [] } },
      { upsert: true },
    ).exec();
    for (const key of keys) {
      await WebsitePluginStateModel.updateOne(
        { deploymentId, "items.key": { $ne: key } },
        { $push: { items: { key, paused: false, problem: null } } },
      ).exec();
    }
  }

  private async ask<T>(
    { userId, productId, slot, view }: SiteRef,
    call: (site: InstaticSite, deploymentId: Types.ObjectId) => Promise<T>,
  ): Promise<T> {
    const { site, deploymentId } = await deploymentService.websiteSite(
      userId,
      productId,
      slot,
    );
    try {
      return await call(site, deploymentId);
    } catch (error) {
      logger.warn(
        `Deployment ${String(deploymentId)}: ${error instanceof Error ? error.message : String(error)}`,
        SOURCE,
        "ask",
      );
      throw siteError(error, view);
    }
  }
}

export const websitePluginService = new WebsitePluginService();
