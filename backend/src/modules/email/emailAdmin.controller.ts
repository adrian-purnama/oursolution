import type { Request, Response } from "express";
import { fail, ok } from "../../utils/respond";
import { parseSearchText } from "../../validation/domain";
import {
  parseCreateMailboxInDto,
  parseEmailGroup,
  parseEmailPlan,
  parseEmailSettingsInDto,
  parseLocalPart,
  parseMailboxPassword,
  parsePaidUntil,
  parsePaused,
  parseUpdateMailboxInDto,
} from "../../validation/email";
import { parseRouteId } from "../../validation/parseParam";
import { parsePageQuery } from "../../validation/payment";
import { emailService } from "./email.service";
import { emailAdminService } from "./emailAdmin.service";
import { emailPriceService } from "./emailPrice.service";

/**
 * Every customer's email, for the team. It can manage mailboxes, but has no
 * way to open one: what is in them is the customer's.
 */
export class EmailAdminController {
  private handle =
    <T>(message: string, fallback: string, run: (req: Request) => Promise<T>) =>
    async (req: Request, res: Response) => {
      // New passwords are among the answers.
      res.setHeader("Cache-Control", "no-store");
      try {
        return ok<T>(res, message, await run(req));
      } catch (error) {
        return fail(res, error, fallback);
      }
    };

  /** One change to one domain, by id. */
  private forOne = <T>(
    message: string,
    fallback: string,
    run: (id: string, req: Request) => Promise<T>,
  ) =>
    this.handle(message, fallback, (req) =>
      run(parseRouteId(req.params.id), req),
    );

  list = this.handle("Email retrieved", "Could not load email", (req) => {
    const { page, pageSize } = parsePageQuery(req.query);
    return emailAdminService.list(
      parseEmailGroup(req.query.group),
      parseSearchText(req.query.search),
      page,
      pageSize,
    );
  });

  settings = this.handle("Prices retrieved", "Could not load the prices", () =>
    emailPriceService.settings(),
  );

  saveSettings = this.handle(
    "Prices saved",
    "Could not save the prices",
    (req) => emailPriceService.saveSettings(parseEmailSettingsInDto(req.body)),
  );

  get = this.forOne("Email retrieved", "Could not load email", (id) =>
    emailAdminService.get(id),
  );

  check = this.forOne("Email checked", "Could not check email", (id) =>
    emailAdminService.check(id),
  );

  setPaused = this.forOne("Saved", "Could not save", (id, req) =>
    emailAdminService.setPaused(id, parsePaused(req.body)),
  );

  setPlan = this.forOne(
    "Plan changed",
    "Could not change the plan",
    (id, req) => emailAdminService.setPlan(id, parseEmailPlan(req.body)),
  );

  setPaidUntil = this.forOne("Saved", "Could not save", (id, req) =>
    emailAdminService.setPaidUntil(id, parsePaidUntil(req.body)),
  );

  mailboxes = this.forOne(
    "Mailboxes retrieved",
    "Could not load the mailboxes",
    async (id) =>
      emailService.mailboxes(...(await emailAdminService.placeOf(id))),
  );

  createMailbox = this.forOne(
    "Mailbox created",
    "Could not create the mailbox",
    async (id, req) =>
      emailService.createMailbox(
        ...(await emailAdminService.placeOf(id)),
        parseCreateMailboxInDto(req.body),
      ),
  );

  updateMailbox = this.forOne(
    "Mailbox saved",
    "Could not save the mailbox",
    async (id, req) => {
      await emailService.updateMailbox(
        ...(await emailAdminService.placeOf(id)),
        parseLocalPart(req.params.localPart),
        parseUpdateMailboxInDto(req.body),
      );
      return null;
    },
  );

  removeMailbox = this.forOne(
    "Mailbox deleted",
    "Could not delete the mailbox",
    async (id, req) => {
      await emailService.removeMailbox(
        ...(await emailAdminService.placeOf(id)),
        parseLocalPart(req.params.localPart),
      );
      return null;
    },
  );

  resetPassword = this.forOne(
    "Password changed",
    "Could not change the password",
    async (id, req) => {
      const localPart = parseLocalPart(req.params.localPart);
      const credentials = await emailService.resetPassword(
        ...(await emailAdminService.placeOf(id)),
        localPart,
        parseMailboxPassword(req.body),
      );
      await emailAdminService.tellPasswordChanged(id, localPart);
      return credentials;
    },
  );
}
