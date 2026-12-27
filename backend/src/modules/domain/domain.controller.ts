import type { Request, Response } from "express";
import type {
  AdminDomainListOutDto,
  AdminDomainOutDto,
  DomainPriceListOutDto,
  DomainPriceOutDto,
  DomainSearchOutDto,
  DomainSettingsOutDto,
  WebsiteDomainsOutDto,
} from "../../dto/domain.dto";
import { fail, ok } from "../../utils/respond";
import { parseSlot } from "../../utils/slot";
import {
  parseChooseDomainInDto,
  parseDomainBoughtInDto,
  parseDomainGroup,
  parseDomainName,
  parseDomainSettingsInDto,
  parseManualPrice,
  parseSearchText,
} from "../../validation/domain";
import { parseRouteId } from "../../validation/parseParam";
import { parsePageQuery } from "../../validation/payment";
import { visitorOf } from "../payment/billingRegion";
import { domainService } from "./domain.service";
import { domainPriceService } from "./domainPrice.service";

/** The signed-in user's own websites' domains. */
export class DomainController {
  /** Public: names for sale, priced for the visitor. */
  search = async (req: Request, res: Response) => {
    try {
      const { region } = await visitorOf(req);
      const data = await domainService.search(
        region,
        parseSearchText(req.query.q),
      );
      return ok<DomainSearchOutDto>(res, "Domains checked", data);
    } catch (error) {
      return fail(res, error, "Could not check domains");
    }
  };

  forWebsite = async (req: Request, res: Response) => {
    try {
      const data = await domainService.forWebsite(
        req.user!.id,
        parseRouteId(req.params.productId),
        parseSlot(req.query.slot),
      );
      return ok<WebsiteDomainsOutDto>(res, "Domain retrieved", data);
    } catch (error) {
      return fail(res, error, "Could not load the domain");
    }
  };

  choose = async (req: Request, res: Response) => {
    try {
      const data = await domainService.choose(
        req.user!.id,
        parseRouteId(req.params.productId),
        parseSlot(req.query.slot),
        parseChooseDomainInDto(req.body),
      );
      return ok<WebsiteDomainsOutDto>(res, "Domain chosen", data);
    } catch (error) {
      return fail(res, error, "Could not choose the domain");
    }
  };

  unchoose = async (req: Request, res: Response) => {
    try {
      const data = await domainService.unchoose(
        req.user!.id,
        parseRouteId(req.params.productId),
        parseSlot(req.query.slot),
      );
      return ok<WebsiteDomainsOutDto>(res, "Domain removed", data);
    } catch (error) {
      return fail(res, error, "Could not remove the domain");
    }
  };

  renewalPayment = async (req: Request, res: Response) => {
    try {
      const paymentId = await domainService.renewalPayment(
        req.user!.id,
        parseRouteId(req.params.id),
      );
      return ok<{ paymentId: string }>(res, "Renewal invoice ready", {
        paymentId,
      });
    } catch (error) {
      return fail(res, error, "Could not make the renewal invoice");
    }
  };
}

/** Admin: every customer's domain, saved prices and how they are sold. */
export class DomainAdminController {
  list = async (req: Request, res: Response) => {
    try {
      const { page, pageSize } = parsePageQuery(req.query);
      const data = await domainService.list(
        parseDomainGroup(req.query.group),
        parseSearchText(req.query.search),
        page,
        pageSize,
      );
      return ok<AdminDomainListOutDto>(res, "Domains retrieved", data);
    } catch (error) {
      return fail(res, error, "Could not load the domains");
    }
  };

  /** One change to one domain, by id. */
  private change =
    (
      message: string,
      fallback: string,
      run: (id: string, body: unknown) => Promise<AdminDomainOutDto>,
    ) =>
    async (req: Request, res: Response) => {
      try {
        const data = await run(parseRouteId(req.params.id), req.body);
        return ok<AdminDomainOutDto>(res, message, data);
      } catch (error) {
        return fail(res, error, fallback);
      }
    };

  saveBought = this.change("Saved", "Could not save the domain", (id, body) =>
    domainService.saveBought(id, parseDomainBoughtInDto(body)),
  );

  changeName = this.change(
    "Name changed",
    "Could not change the name",
    (id, body) => domainService.changeName(id, parseDomainName(body)),
  );

  saveRenewed = this.change(
    "Renewal saved",
    "Could not save the renewal",
    (id, body) => domainService.saveRenewed(id, parseDomainBoughtInDto(body)),
  );

  retryCloudflare = this.change(
    "Asked Cloudflare again",
    "Could not add the domain to Cloudflare",
    (id) => domainService.retryCloudflare(id),
  );

  activate = this.change(
    "Activation started",
    "Could not activate the domain",
    (id) => domainService.activate(id),
  );

  cancelOrder = this.change(
    "Order cancelled",
    "Could not cancel the order",
    (id) => domainService.cancelOrder(id),
  );

  settings = async (_req: Request, res: Response) => {
    try {
      return ok<DomainSettingsOutDto>(
        res,
        "Domain settings",
        await domainPriceService.settings(),
      );
    } catch (error) {
      return fail(res, error, "Could not load the domain settings");
    }
  };

  saveSettings = async (req: Request, res: Response) => {
    try {
      const data = await domainPriceService.saveSettings(
        parseDomainSettingsInDto(req.body),
      );
      return ok<DomainSettingsOutDto>(res, "Domain settings saved", data);
    } catch (error) {
      return fail(res, error, "Could not save the domain settings");
    }
  };

  private async pricesOf(req: Request): Promise<DomainPriceListOutDto> {
    const { page, pageSize } = parsePageQuery(req.query);
    return domainPriceService.list(
      parseSearchText(req.query.search),
      page,
      pageSize,
    );
  }

  listPrices = async (req: Request, res: Response) => {
    try {
      const data = await this.pricesOf(req);
      return ok<DomainPriceListOutDto>(res, "Saved prices retrieved", data);
    } catch (error) {
      return fail(res, error, "Could not load the saved prices");
    }
  };

  /** Body: `{ name }`: checks it, or the name with every ending sold. */
  checkPrice = async (req: Request, res: Response) => {
    try {
      const name = (req.body as { name?: unknown } | null)?.name;
      await domainPriceService.check(parseSearchText(name));
      return ok(res, "Domain checked", null);
    } catch (error) {
      return fail(res, error, "Could not check the domain");
    }
  };

  setPrice = async (req: Request, res: Response) => {
    try {
      const data = await domainPriceService.setManualPrice(
        parseRouteId(req.params.id),
        parseManualPrice(req.body),
      );
      return ok<DomainPriceOutDto>(res, "Price saved", data);
    } catch (error) {
      return fail(res, error, "Could not save the price");
    }
  };

  refreshPrice = async (req: Request, res: Response) => {
    try {
      const data = await domainPriceService.refresh(
        parseRouteId(req.params.id),
      );
      return ok<DomainPriceOutDto>(res, "Price updated", data);
    } catch (error) {
      return fail(res, error, "Could not update the price");
    }
  };

  removePrice = async (req: Request, res: Response) => {
    try {
      await domainPriceService.remove(parseRouteId(req.params.id));
      return ok(res, "Saved price removed", null);
    } catch (error) {
      return fail(res, error, "Could not remove the saved price");
    }
  };
}
