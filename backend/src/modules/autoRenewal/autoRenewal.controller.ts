import type { Request, Response } from "express";
import type {
  AdminAutoRenewalListOutDto,
  AdminUserAutoRenewalsOutDto,
  AutoRenewalOutDto,
  MyAutoRenewalsOutDto,
} from "../../dto/autoRenewal.dto";
import { fail, ok } from "../../utils/respond";
import {
  parseAutoRenewalPatchInDto,
  parseAutoRenewalStatus,
} from "../../validation/autoRenewal";
import { parseRouteId } from "../../validation/parseParam";
import { parsePageQuery } from "../../validation/payment";
import { parseSlot } from "../../utils/slot";
import {
  autoRenewalService,
  autoRenewalsOf,
  listAllAutoRenewals,
  myAutoRenewals,
  toAutoRenewalOuts,
} from "./autoRenewal.service";

export class AutoRenewalController {
  /** The signed-in user's subscriptions, how each renews, and their card. */
  listOwn = async (req: Request, res: Response) => {
    try {
      const data = await myAutoRenewals(req.user!.id);
      return ok<MyAutoRenewalsOutDto>(res, "Auto-renewals retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load auto-renewals");
    }
  };

  /** Turn one of the user's products on or off, or pick its next variant. */
  setOwn = async (req: Request, res: Response) => {
    try {
      const productId = parseRouteId(req.params.productId);
      const patch = parseAutoRenewalPatchInDto(req.body);
      await autoRenewalService.setOwn(
        req.user!.id,
        productId,
        patch,
        new Date(),
        parseSlot(req.query.slot),
      );
      const data = await myAutoRenewals(req.user!.id);
      return ok<MyAutoRenewalsOutDto>(res, "Auto-renewal updated", data);
    } catch (error) {
      return fail(res, error, "Failed to update auto-renewal");
    }
  };

  /** Forget the user's saved card; every auto-renewal turns off. */
  removeCard = async (req: Request, res: Response) => {
    try {
      await autoRenewalService.removeCard(req.user!.id);
      const data = await myAutoRenewals(req.user!.id);
      return ok<MyAutoRenewalsOutDto>(res, "Saved card removed", data);
    } catch (error) {
      return fail(res, error, "Failed to remove the saved card");
    }
  };

  /** Admin: every auto-renewal, by `?status=`. */
  listAll = async (req: Request, res: Response) => {
    try {
      const { page, pageSize } = parsePageQuery(req.query);
      const data = await listAllAutoRenewals(
        parseAutoRenewalStatus(req.query.status),
        page,
        pageSize,
      );
      return ok<AdminAutoRenewalListOutDto>(
        res,
        "Auto-renewals retrieved",
        data,
      );
    } catch (error) {
      return fail(res, error, "Failed to load auto-renewals");
    }
  };

  /** Admin: one user's auto-renewals and saved card. */
  listForUser = async (req: Request, res: Response) => {
    try {
      const data = await autoRenewalsOf(parseRouteId(req.params.id));
      return ok<AdminUserAutoRenewalsOutDto>(
        res,
        "Auto-renewals retrieved",
        data,
      );
    } catch (error) {
      return fail(res, error, "Failed to load auto-renewals");
    }
  };

  /** Admin: turn off a user's auto-renewal. */
  turnOff = async (req: Request, res: Response) => {
    try {
      const record = await autoRenewalService.turnOffByAdmin(
        parseRouteId(req.params.renewalId),
      );
      const [data] = await toAutoRenewalOuts([record]);
      return ok<AutoRenewalOutDto>(res, "Auto-renewal turned off", data);
    } catch (error) {
      return fail(res, error, "Failed to turn off auto-renewal");
    }
  };

  /** Admin: try a renewal now, charging it when it is due. */
  retry = async (req: Request, res: Response) => {
    try {
      const record = await autoRenewalService.retryNow(
        parseRouteId(req.params.renewalId),
      );
      const [data] = await toAutoRenewalOuts([record]);
      return ok<AutoRenewalOutDto>(res, "Auto-renewal retried", data);
    } catch (error) {
      return fail(res, error, "Failed to retry auto-renewal");
    }
  };
}
