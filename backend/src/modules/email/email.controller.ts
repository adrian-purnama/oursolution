import type { Request, Response } from "express";
import { fail, ok } from "../../utils/respond";
import { parseDomainName } from "../../validation/domain";
import { parseSlot, type Slot } from "../../utils/slot";
import {
  parseChooseEmailInDto,
  parseCreateMailboxInDto,
  parseEmailMonths,
  parseLocalPart,
  parseMailboxPassword,
  parseStartEmailInDto,
  parseUpdateMailboxInDto,
} from "../../validation/email";
import { parseRouteId } from "../../validation/parseParam";
import { emailService } from "./email.service";

/** Email on the signed-in user's own websites' domains. */
export class EmailController {
  /** One call about one of their websites. */
  private handle =
    <T>(
      message: string,
      fallback: string,
      run: (
        userId: string,
        productId: string,
        slot: Slot,
        req: Request,
      ) => Promise<T>,
    ) =>
    async (req: Request, res: Response) => {
      // Passwords and sign-in links are among the answers.
      res.setHeader("Cache-Control", "no-store");
      try {
        const data = await run(
          req.user!.id,
          parseRouteId(req.params.productId),
          parseSlot(req.query.slot),
          req,
        );
        return ok<T>(res, message, data);
      } catch (error) {
        return fail(res, error, fallback);
      }
    };

  forWebsite = this.handle(
    "Email retrieved",
    "Could not load email",
    (userId, productId, slot) =>
      emailService.forWebsite(userId, productId, slot),
  );

  start = this.handle(
    "Email is being set up",
    "Could not turn on email",
    (userId, productId, slot, req) =>
      emailService.start(
        userId,
        productId,
        slot,
        parseStartEmailInDto(req.body),
      ),
  );

  choose = this.handle(
    "Email chosen",
    "Could not choose email",
    (userId, productId, slot, req) =>
      emailService.choose(
        userId,
        productId,
        slot,
        parseChooseEmailInDto(req.body),
      ),
  );

  cancel = this.handle(
    "Email removed",
    "Could not remove email",
    (userId, productId, slot) => emailService.cancel(userId, productId, slot),
  );

  changeDomain = this.handle(
    "Email is being set up",
    "Could not change the domain",
    (userId, productId, slot, req) =>
      emailService.changeDomain(
        userId,
        productId,
        slot,
        parseDomainName(req.body),
      ),
  );

  pay = this.handle(
    "Invoice ready",
    "Could not make the invoice",
    async (userId, productId, slot, req) => ({
      paymentId: await emailService.pay(
        userId,
        productId,
        slot,
        // Left out: as they paid before.
        req.body?.months === undefined ? undefined : parseEmailMonths(req.body),
      ),
    }),
  );

  check = this.handle(
    "Email checked",
    "Could not check email",
    (userId, productId, slot) => emailService.check(userId, productId, slot),
  );

  mailboxes = this.handle(
    "Mailboxes retrieved",
    "Could not load the mailboxes",
    (userId, productId, slot) =>
      emailService.mailboxes(userId, productId, slot),
  );

  createMailbox = this.handle(
    "Mailbox created",
    "Could not create the mailbox",
    (userId, productId, slot, req) =>
      emailService.createMailbox(
        userId,
        productId,
        slot,
        parseCreateMailboxInDto(req.body),
      ),
  );

  updateMailbox = this.handle(
    "Mailbox saved",
    "Could not save the mailbox",
    async (userId, productId, slot, req) => {
      await emailService.updateMailbox(
        userId,
        productId,
        slot,
        parseLocalPart(req.params.localPart),
        parseUpdateMailboxInDto(req.body),
      );
      return null;
    },
  );

  removeMailbox = this.handle(
    "Mailbox deleted",
    "Could not delete the mailbox",
    async (userId, productId, slot, req) => {
      await emailService.removeMailbox(
        userId,
        productId,
        slot,
        parseLocalPart(req.params.localPart),
      );
      return null;
    },
  );

  resetPassword = this.handle(
    "Password changed",
    "Could not change the password",
    (userId, productId, slot, req) =>
      emailService.resetPassword(
        userId,
        productId,
        slot,
        parseLocalPart(req.params.localPart),
        parseMailboxPassword(req.body),
      ),
  );

  webmail = this.handle(
    "Webmail ready",
    "Could not open webmail",
    async (userId, productId, slot, req) => ({
      url: await emailService.webmailUrl(
        userId,
        productId,
        slot,
        parseLocalPart(req.params.localPart),
      ),
    }),
  );
}
