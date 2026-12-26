import type { Request, Response } from "express";
import type { ContactDetails } from "../../models/appconfig/appconfig.interface";
import { appConfigService } from "./appConfig.service";
import { fail, ok } from "../../utils/respond";
import { domainPriceService } from "../domain/domainPrice.service";

export class AppConfigController {
  getBranding = (_req: Request, res: Response) => {
    const { appName, appLogo } = appConfigService.getAppConfig();

    return ok<{ appName: string; appLogo: string | null }>(
      res,
      "Branding retrieved",
      { appName, appLogo },
    );
  };

  getContact = (_req: Request, res: Response) => {
    return ok<ContactDetails>(
      res,
      "Contact details retrieved",
      appConfigService.getContact(),
    );
  };

  /** Whether domains are for sale, for the search on the home page. */
  getDomains = async (_req: Request, res: Response) => {
    try {
      const { selling } = await domainPriceService.settings();
      return ok<{ selling: boolean }>(res, "Domain sales retrieved", {
        selling,
      });
    } catch (error) {
      return fail(res, error, "Could not check domain sales");
    }
  };
}
