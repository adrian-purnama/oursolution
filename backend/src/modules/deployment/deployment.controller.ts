import type { Request, Response } from "express";
import type {
  AdminDeploymentRowOutDto,
  DeploymentBulkOutDto,
  DeploymentOutDto,
  DeploymentSyncOutDto,
  SetWebsiteTemplateOutDto,
  WebsiteAddressCheckOutDto,
  WebsiteStatusDto,
} from "../../dto/deployment.dto";
import type { PaymentOutDto } from "../../dto/payment.dto";
import {
  parseAddressName,
  parseChangeWebsiteAddressInDto,
  parseDeploymentActionInDto,
  parseDeploymentBulkInDto,
  parseUpdateDeploymentOverridesInDto,
  parseUpdateDeploymentValuesInDto,
} from "../../validation/deployment";
import {
  parseSetWebsiteTemplateInDto,
  parseUseTemplateInDto,
} from "../../validation/template";
import { parseParam, parseRouteId } from "../../validation/parseParam";
import { deploymentService, type DeploymentView } from "./deployment.service";
import { fail, ok } from "../../utils/respond";
import { parseSlot, type Slot } from "../../utils/slot";

/** Whose deployments: the signed-in user's, or (admin) the route's user. */
function target(req: Request, view: DeploymentView): string {
  return view === "customer" ? req.user!.id : parseRouteId(req.params.id);
}

function productIdOf(req: Request): string {
  return parseParam(req.params.productId, {
    label: "product id",
    objectId: true,
  });
}

/** Which of the user's websites, from `?slot=`; the first when missing. */
function slotOfRequest(req: Request): Slot {
  return parseSlot(req.query.slot);
}

/**
 * Deployments of a user's subscriptions. The same handlers serve customers
 * (their own, vague step names) and admins (anyone's, with errors).
 */
export class DeploymentController {
  constructor(private readonly view: DeploymentView) {}

  /** Admin: every user's deployments at once. */
  listAll = async (_req: Request, res: Response) => {
    try {
      const data = await deploymentService.listAll();
      return ok<AdminDeploymentRowOutDto[]>(res, "Deployments retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load deployments");
    }
  };

  /** Admin: bring every deployment in step with Dokploy and Cloudflare. */
  syncAll = async (_req: Request, res: Response) => {
    try {
      const data = await deploymentService.syncAll();
      return ok<DeploymentSyncOutDto>(res, "Deployments synced", data);
    } catch (error) {
      return fail(res, error, "Failed to sync deployments");
    }
  };

  /** Admin: turn on, turn off or erase many deployments at once. */
  bulk = async (req: Request, res: Response) => {
    try {
      const input = parseDeploymentBulkInDto(req.body);
      const data = await deploymentService.bulk(input, req.user!.id);
      return ok<DeploymentBulkOutDto>(res, "Bulk action done", data);
    } catch (error) {
      return fail(res, error, "Failed to run the bulk action");
    }
  };

  list = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.list(
        target(req, this.view),
        this.view,
      );
      return ok<DeploymentOutDto[]>(res, "Deployments retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load deployments");
    }
  };

  get = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.get(
        target(req, this.view),
        productIdOf(req),
        this.view,
        slotOfRequest(req),
      );
      return ok<DeploymentOutDto>(res, "Deployment retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the deployment");
    }
  };

  updateValues = async (req: Request, res: Response) => {
    try {
      const { values } = parseUpdateDeploymentValuesInDto(req.body);
      const data = await deploymentService.updateValues(
        target(req, this.view),
        productIdOf(req),
        values,
        this.view,
        slotOfRequest(req),
      );
      return ok<DeploymentOutDto>(res, "Settings saved", data);
    } catch (error) {
      return fail(res, error, "Failed to save the settings");
    }
  };

  /** Admin: replace the deployment's overrides of the product. */
  updateOverrides = async (req: Request, res: Response) => {
    try {
      const input = parseUpdateDeploymentOverridesInDto(req.body);
      const data = await deploymentService.updateOverrides(
        target(req, this.view),
        productIdOf(req),
        input,
        req.user!.id,
        slotOfRequest(req),
      );
      return ok<DeploymentOutDto>(res, "Overrides saved", data);
    } catch (error) {
      return fail(res, error, "Failed to save the overrides");
    }
  };

  runCommand = async (req: Request, res: Response) => {
    try {
      const commandId = parseParam(req.params.commandId, {
        label: "command id",
      });
      const data = await deploymentService.startCommand(
        target(req, this.view),
        productIdOf(req),
        commandId,
        req.user!.id,
        this.view,
        slotOfRequest(req),
      );
      return ok<DeploymentOutDto>(res, "Started", data, 202);
    } catch (error) {
      return fail(res, error, "Failed to run the command");
    }
  };

  /** Customer: email a new link to choose the website's password. */
  sendWebsiteInvitation = async (req: Request, res: Response) => {
    try {
      await deploymentService.sendWebsiteInvitation(
        target(req, this.view),
        productIdOf(req),
        slotOfRequest(req),
      );
      return ok(res, "Sent", null);
    } catch (error) {
      return fail(res, error, "Failed to send the link");
    }
  };

  /** Customer: a new link to choose the website's password, not emailed. */
  websitePasswordLink = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.websitePasswordLink(
        target(req, this.view),
        productIdOf(req),
        slotOfRequest(req),
      );
      return ok(res, "Password link", data);
    } catch (error) {
      return fail(res, error, "Failed to make the link");
    }
  };

  /** Customer: a link to choose a new website password (forgot it). */
  websitePasswordReset = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.websitePasswordReset(
        target(req, this.view),
        productIdOf(req),
        slotOfRequest(req),
      );
      return ok(res, "Reset link", data);
    } catch (error) {
      return fail(res, error, "Failed to make the link");
    }
  };

  /** Customer: cancel a website still being set up, and its unpaid invoices. */
  cancelWebsiteDraft = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.cancelWebsiteDraft(
        target(req, this.view),
        productIdOf(req),
        slotOfRequest(req),
      );
      return ok<{ cancelledInvoices: string[] }>(
        res,
        "Website cancelled",
        data,
      );
    } catch (error) {
      return fail(res, error, "Failed to cancel the website");
    }
  };

  /** Customer: choose the template a new website starts with. */
  setTemplate = async (req: Request, res: Response) => {
    try {
      const { templateId } = parseSetWebsiteTemplateInDto(req.body);
      const data = await deploymentService.setWebsiteTemplate(
        target(req, this.view),
        productIdOf(req),
        templateId,
        slotOfRequest(req),
      );
      return ok<SetWebsiteTemplateOutDto>(res, "Template saved", data);
    } catch (error) {
      return fail(res, error, "Failed to save the template");
    }
  };

  /** Whether a website could have the address in `?name=`. */
  checkAddress = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.checkWebsiteAddress(
        target(req, this.view),
        productIdOf(req),
        parseAddressName(req.query.name),
        slotOfRequest(req),
      );
      return ok<WebsiteAddressCheckOutDto>(res, "Address checked", data);
    } catch (error) {
      return fail(res, error, "Failed to check the address");
    }
  };

  /** Changes a website's address; a running one is redeployed onto it. */
  changeAddress = async (req: Request, res: Response) => {
    try {
      const { name } = parseChangeWebsiteAddressInDto(req.body);
      const data = await deploymentService.changeWebsiteAddress(
        target(req, this.view),
        productIdOf(req),
        name,
        req.user!.id,
        this.view,
        slotOfRequest(req),
      );
      return ok<DeploymentOutDto>(res, "Address saved", data);
    } catch (error) {
      return fail(res, error, "Failed to change the address");
    }
  };

  /** Customer: the paid invoices of one of their websites. */
  websiteInvoices = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.websiteInvoices(
        target(req, this.view),
        productIdOf(req),
        slotOfRequest(req),
      );
      return ok<PaymentOutDto[]>(res, "Invoices retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the invoices");
    }
  };

  /** Customer: put their template, or a blank site, on a running website. */
  useTemplate = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.useTemplate(
        target(req, this.view),
        productIdOf(req),
        parseUseTemplateInDto(req.body),
        req.user!.id,
        slotOfRequest(req),
      );
      return ok<DeploymentOutDto>(res, "Started", data, 202);
    } catch (error) {
      return fail(res, error, "Failed to use the template");
    }
  };

  /** Whether the customer has chosen their website's password. */
  websiteStatus = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.websiteStatus(
        target(req, this.view),
        productIdOf(req),
        slotOfRequest(req),
      );
      return ok<WebsiteStatusDto>(res, "Website status", data);
    } catch (error) {
      return fail(res, error, "Failed to read the website status");
    }
  };

  /** Admin: a one-time link into the website's admin as its owner. */
  websiteOwnerLink = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.websiteOwnerLink(
        target(req, this.view),
        productIdOf(req),
        slotOfRequest(req),
      );
      return ok<{ url: string; expiresAt: string }>(res, "Link ready", data);
    } catch (error) {
      return fail(res, error, "Failed to make the link");
    }
  };

  /**
   * Customer: the website the wizard sets up. Their unfinished one when
   * they have one, else a new draft in their next free slot.
   */
  startWebsite = async (req: Request, res: Response) => {
    try {
      const data = await deploymentService.startWebsite(req.user!.id);
      return ok<DeploymentOutDto>(res, "Website ready to set up", data);
    } catch (error) {
      return fail(res, error, "Failed to start a website");
    }
  };

  start = async (req: Request, res: Response) => {
    try {
      const { action } = parseDeploymentActionInDto(req.body);
      const data = await deploymentService.start(
        target(req, this.view),
        productIdOf(req),
        action,
        req.user!.id,
        this.view,
        slotOfRequest(req),
      );
      return ok<DeploymentOutDto>(res, "Started", data, 202);
    } catch (error) {
      return fail(res, error, "Failed to start");
    }
  };
}
