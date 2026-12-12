import type { Request, Response } from "express";
import type {
  AdminCustomAppOutDto,
  CustomAppOutDto,
} from "../../dto/customApp.dto";
import { fail, ok } from "../../utils/respond";
import {
  parseCreateCustomAppInDto,
  parseDokployId,
  parseSetResourceInDto,
  parseUpdateCustomAppInDto,
} from "../../validation/customApp";
import { parseRouteId } from "../../validation/parseParam";
import { customAppService } from "./customApp.service";

export class CustomAppController {
  /** The signed-in user's custom apps. */
  listOwn = async (req: Request, res: Response) => {
    try {
      const data = await customAppService.listFor(req.user!.id);
      return ok<CustomAppOutDto[]>(res, "Custom apps retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load custom apps");
    }
  };

  /** One of the signed-in user's custom apps. */
  getOwn = async (req: Request, res: Response) => {
    try {
      const data = await customAppService.getFor(
        req.user!.id,
        parseRouteId(req.params.id),
      );
      return ok<CustomAppOutDto>(res, "Custom app retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the custom app");
    }
  };

  /** Turn one resource of the user's own app on or off. */
  setResource = async (req: Request, res: Response) => {
    try {
      const { on } = parseSetResourceInDto(req.body);
      const data = await customAppService.setResource(
        req.user!.id,
        parseRouteId(req.params.id),
        parseDokployId(req.params.resourceId, "resource"),
        on,
      );
      return ok<CustomAppOutDto>(res, on ? "Turned on" : "Turned off", data);
    } catch (error) {
      return fail(res, error, "Failed to switch the resource");
    }
  };

  /** Admin: every custom app. */
  listAll = async (_req: Request, res: Response) => {
    try {
      const data = await customAppService.listAll();
      return ok<AdminCustomAppOutDto[]>(res, "Custom apps retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load custom apps");
    }
  };

  /** Admin: map a Dokploy project to a user, with a price and period. */
  create = async (req: Request, res: Response) => {
    try {
      const data = await customAppService.create(
        parseCreateCustomAppInDto(req.body),
      );
      return ok<AdminCustomAppOutDto>(res, "Custom app added", data, 201);
    } catch (error) {
      return fail(res, error, "Failed to add the custom app");
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const data = await customAppService.update(
        parseRouteId(req.params.id),
        parseUpdateCustomAppInDto(req.body),
      );
      return ok<AdminCustomAppOutDto>(res, "Custom app saved", data);
    } catch (error) {
      return fail(res, error, "Failed to save the custom app");
    }
  };

  remove = async (req: Request, res: Response) => {
    try {
      await customAppService.remove(parseRouteId(req.params.id));
      return ok(res, "Custom app removed", null);
    } catch (error) {
      return fail(res, error, "Failed to remove the custom app");
    }
  };
}
