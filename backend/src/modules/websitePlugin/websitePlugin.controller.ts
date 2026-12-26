import type { Request, Response } from "express";
import type {
  PluginCheckOutDto,
  PluginSettingsDto,
  SitePluginsOutDto,
  WebsitePluginOutDto,
} from "../../dto/websitePlugin.dto";
import type { DeploymentView } from "../deployment/deployment.service";
import { fail, ok } from "../../utils/respond";
import { parseSlot } from "../../utils/slot";
import { parseParam, parseRouteId } from "../../validation/parseParam";
import {
  parseAssignPluginInDto,
  parseInstallPluginInDto,
  parsePluginKey,
  parsePluginSettingsInDto,
  parseSetPluginEnabledInDto,
  parseUpdatePluginInDto,
  parseUploadPluginInDto,
} from "../../validation/websitePlugin";
import { websitePluginService, type SiteRef } from "./websitePlugin.service";

/** The signed-in user's website, or (admin) the route's user's. */
function siteOf(req: Request, view: DeploymentView): SiteRef {
  return {
    view,
    userId: view === "customer" ? req.user!.id : parseRouteId(req.params.id),
    productId: parseParam(req.params.productId, {
      label: "product id",
      objectId: true,
    }),
    slot: parseSlot(req.query.slot),
  };
}

function zipOf(req: Request): Express.Multer.File {
  if (!req.file) throw new Error("Choose a ZIP first");
  return req.file;
}

/**
 * The plugin catalog (admins), and the plugins on one website: a
 * customer's own, or (admin) anyone's.
 */
export class WebsitePluginController {
  constructor(private readonly view: DeploymentView) {}

  list = async (_req: Request, res: Response) => {
    try {
      const data = await websitePluginService.list();
      return ok<WebsitePluginOutDto[]>(res, "Plugins retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the plugins");
    }
  };

  check = async (req: Request, res: Response) => {
    try {
      const data = await websitePluginService.check(zipOf(req).buffer);
      return ok<PluginCheckOutDto>(res, "Plugin checked", data);
    } catch (error) {
      return fail(res, error, "Failed to check the plugin");
    }
  };

  upload = async (req: Request, res: Response) => {
    try {
      const file = zipOf(req);
      const { permissions } = parseUploadPluginInDto(req.body);
      const data = await websitePluginService.upload(
        file.buffer,
        file.originalname,
        permissions,
      );
      return ok<WebsitePluginOutDto>(res, "Plugin saved", data, 201);
    } catch (error) {
      return fail(res, error, "Failed to save the plugin");
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const data = await websitePluginService.update(
        parseRouteId(req.params.id),
        parseUpdatePluginInDto(req.body),
      );
      return ok<WebsitePluginOutDto>(res, "Plugin saved", data);
    } catch (error) {
      return fail(res, error, "Failed to save the plugin");
    }
  };

  /** Puts the version we have on every website with an older one. */
  rollOut = async (req: Request, res: Response) => {
    try {
      const data = await websitePluginService.rollOut(
        parseRouteId(req.params.id),
      );
      return ok<WebsitePluginOutDto>(res, "Updating the websites", data);
    } catch (error) {
      return fail(res, error, "Failed to update the websites");
    }
  };

  setImage = async (req: Request, res: Response) => {
    try {
      if (!req.file) throw new Error("Choose an image first");
      const data = await websitePluginService.setImage(
        parseRouteId(req.params.id),
        req.file.buffer,
      );
      return ok<WebsitePluginOutDto>(res, "Image saved", data);
    } catch (error) {
      return fail(res, error, "Failed to save the image");
    }
  };

  removeImage = async (req: Request, res: Response) => {
    try {
      const data = await websitePluginService.removeImage(
        parseRouteId(req.params.id),
      );
      return ok<WebsitePluginOutDto>(res, "Image removed", data);
    } catch (error) {
      return fail(res, error, "Failed to remove the image");
    }
  };

  remove = async (req: Request, res: Response) => {
    try {
      await websitePluginService.remove(parseRouteId(req.params.id));
      return ok(res, "Plugin deleted", null);
    } catch (error) {
      return fail(res, error, "Failed to delete the plugin");
    }
  };

  onSite = async (req: Request, res: Response) => {
    try {
      const data = await websitePluginService.onSite(siteOf(req, this.view));
      return ok<SitePluginsOutDto>(res, "Plugins retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the website's plugins");
    }
  };

  install = async (req: Request, res: Response) => {
    try {
      const { pluginId } = parseInstallPluginInDto(req.body);
      await websitePluginService.install(siteOf(req, this.view), pluginId);
      return ok(res, "Plugin installed", null);
    } catch (error) {
      return fail(res, error, "Failed to install the plugin");
    }
  };

  /** Admin: whether one website's customer may add a private plugin. */
  assign = async (req: Request, res: Response) => {
    try {
      const { assigned } = parseAssignPluginInDto(req.body);
      await websitePluginService.assign(
        siteOf(req, this.view),
        parsePluginKey(req.params.key),
        assigned,
      );
      return ok(res, "Plugin saved", null);
    } catch (error) {
      return fail(res, error, "Failed to assign the plugin");
    }
  };

  setEnabled = async (req: Request, res: Response) => {
    try {
      const { enabled } = parseSetPluginEnabledInDto(req.body);
      await websitePluginService.setEnabled(
        siteOf(req, this.view),
        parsePluginKey(req.params.key),
        enabled,
      );
      return ok(res, "Plugin saved", null);
    } catch (error) {
      return fail(res, error, "Failed to change the plugin");
    }
  };

  settings = async (req: Request, res: Response) => {
    try {
      const data = await websitePluginService.settings(
        siteOf(req, this.view),
        parsePluginKey(req.params.key),
      );
      return ok<PluginSettingsDto>(res, "Settings retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the settings");
    }
  };

  saveSettings = async (req: Request, res: Response) => {
    try {
      const { values } = parsePluginSettingsInDto(req.body);
      await websitePluginService.saveSettings(
        siteOf(req, this.view),
        parsePluginKey(req.params.key),
        values,
      );
      return ok(res, "Settings saved", null);
    } catch (error) {
      return fail(res, error, "Failed to save the settings");
    }
  };

  uninstall = async (req: Request, res: Response) => {
    try {
      await websitePluginService.uninstall(
        siteOf(req, this.view),
        parsePluginKey(req.params.key),
      );
      return ok(res, "Plugin removed", null);
    } catch (error) {
      return fail(res, error, "Failed to remove the plugin");
    }
  };
}
