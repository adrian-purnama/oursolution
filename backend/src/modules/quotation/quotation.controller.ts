import type { Request, Response } from "express";
import type {
  AcceptQuotationOutDto,
  PublicQuotationOutDto,
  QuotationListOutDto,
  QuotationOutDto,
  SendQuotationOutDto,
} from "../../dto/quotation.dto";
import { logger } from "../../logger/logger";
import { fail, ok } from "../../utils/respond";
import { UserError } from "../../utils/userError";
import { parseParam, parseRouteId } from "../../validation/parseParam";
import { parseInvoiceLang, parsePageQuery } from "../../validation/payment";
import {
  parseAcceptedVersion,
  parseAcceptForUser,
  parseDeclineReason,
  parseQuotationInDto,
} from "../../validation/quotation";
import { notifyInvoiceIssued } from "../payment/payment.invoice";
import { ChargeFailedError, CheckoutError } from "../payment/payment.errors";
import {
  emailQuotation,
  notifyQuotationAnswered,
  notifyQuotationSent,
  quotationPdfFor,
} from "./quotation.document";
import {
  listQuotations,
  QUOTATION_STATES,
  quotationService,
  toPublicQuotationOut,
  toQuotationOut,
} from "./quotation.service";

const logSource = "modules/quotation/quotation.controller.ts";

function sendPdf(res: Response, pdf: { buffer: Buffer; filename: string }) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${pdf.filename}"`,
  );
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(pdf.buffer);
}

function tokenOf(req: Request): string {
  return parseParam(req.params.token, { label: "quotation" }).slice(0, 100);
}

/** After answering: a message that cannot be sent undoes nothing. */
function inBackground(what: string, work: Promise<void>): void {
  void work.catch((error: unknown) =>
    logger.error(
      `${what} failed: ${error instanceof Error ? error.message : String(error)}`,
      logSource,
      "inBackground",
    ),
  );
}

export class QuotationController {
  /** Admin: `?status=&search=&page=&pageSize=`. */
  list = async (req: Request, res: Response) => {
    try {
      const { page, pageSize } = parsePageQuery(req.query);
      const { status, search } = req.query;
      const data = await listQuotations(
        {
          state: QUOTATION_STATES.find((known) => known === status) ?? null,
          search: typeof search === "string" ? search.slice(0, 200) : "",
        },
        page,
        pageSize,
      );
      return ok<QuotationListOutDto>(res, "Quotations retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load quotations");
    }
  };

  get = async (req: Request, res: Response) => {
    try {
      const quotation = await quotationService.get(parseRouteId(req.params.id));
      return ok<QuotationOutDto>(
        res,
        "Quotation retrieved",
        toQuotationOut(quotation),
      );
    } catch (error) {
      return fail(res, error, "Failed to load the quotation");
    }
  };

  create = async (req: Request, res: Response) => {
    try {
      const quotation = await quotationService.create(
        parseQuotationInDto(req.body),
      );
      return ok<QuotationOutDto>(
        res,
        `Quotation ${quotation.number} saved`,
        toQuotationOut(quotation),
        201,
      );
    } catch (error) {
      return fail(res, error, "Could not save the quotation");
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const quotation = await quotationService.update(
        parseRouteId(req.params.id),
        parseQuotationInDto(req.body),
      );
      return ok<QuotationOutDto>(
        res,
        `Quotation ${quotation.number} saved`,
        toQuotationOut(quotation),
      );
    } catch (error) {
      return fail(res, error, "Could not save the quotation");
    }
  };

  duplicate = async (req: Request, res: Response) => {
    try {
      const quotation = await quotationService.duplicate(
        parseRouteId(req.params.id),
      );
      return ok<QuotationOutDto>(
        res,
        `Copied to ${quotation.number}`,
        toQuotationOut(quotation),
        201,
      );
    } catch (error) {
      return fail(res, error, "Could not copy the quotation");
    }
  };

  remove = async (req: Request, res: Response) => {
    try {
      await quotationService.remove(parseRouteId(req.params.id));
      return ok(res, "Quotation deleted", null);
    } catch (error) {
      return fail(res, error, "Could not delete the quotation");
    }
  };

  /** Admin: open the link for the customer. Body `{ email }`: mail it too. */
  send = async (req: Request, res: Response) => {
    try {
      const id = parseRouteId(req.params.id);
      const wantsEmail =
        (req.body as { email?: unknown } | null)?.email === true;
      if (wantsEmail && !(await quotationService.get(id)).customer.email) {
        throw new UserError("Add an email address first");
      }
      const quotation = await quotationService.send(id);
      inBackground("Notifying the user", notifyQuotationSent(quotation));
      const emailed = wantsEmail ? await emailQuotation(quotation) : false;
      return ok<SendQuotationOutDto>(
        res,
        emailed
          ? `Quotation ${quotation.number} emailed`
          : `Quotation ${quotation.number} is ready to share`,
        { quotation: toQuotationOut(quotation), emailed },
      );
    } catch (error) {
      return fail(res, error, "Could not send the quotation");
    }
  };

  /** Admin: the customer agreed some other way. */
  acceptFor = async (req: Request, res: Response) => {
    try {
      const { quotation, invoice } = await quotationService.acceptFor(
        parseRouteId(req.params.id),
        parseAcceptForUser(req.body),
      );
      void notifyInvoiceIssued(invoice.paymentId);
      return ok<QuotationOutDto>(
        res,
        `Invoice ${invoice.invoiceNumber} made`,
        toQuotationOut(quotation),
      );
    } catch (error) {
      return fail(res, error, "Could not make the invoice");
    }
  };

  pdf = async (req: Request, res: Response) => {
    try {
      return sendPdf(
        res,
        await quotationPdfFor(
          await quotationService.get(parseRouteId(req.params.id)),
        ),
      );
    } catch (error) {
      return fail(res, error, "Could not make the PDF");
    }
  };

  /** Public: whoever has the link. */
  getPublic = async (req: Request, res: Response) => {
    try {
      const quotation = await quotationService.byToken(tokenOf(req));
      return ok<PublicQuotationOutDto>(
        res,
        "Quotation retrieved",
        toPublicQuotationOut(quotation),
      );
    } catch (error) {
      return fail(res, error, "Failed to load the quotation");
    }
  };

  pdfPublic = async (req: Request, res: Response) => {
    try {
      const quotation = await quotationService.byToken(tokenOf(req));
      return sendPdf(
        res,
        await quotationPdfFor(
          quotation,
          parseInvoiceLang(req.query.lang) ?? undefined,
        ),
      );
    } catch (error) {
      return fail(res, error, "Could not make the PDF");
    }
  };

  /** Signed in: body `{ version }`. Answers with the invoice to pay. */
  accept = async (req: Request, res: Response) => {
    try {
      const { quotation, invoice } = await quotationService.accept(
        tokenOf(req),
        req.user!.id,
        parseAcceptedVersion(req.body),
      );
      void notifyInvoiceIssued(invoice.paymentId);
      inBackground("Telling the team", notifyQuotationAnswered(quotation));
      return ok<AcceptQuotationOutDto>(res, "Quotation accepted", invoice);
    } catch (error) {
      // Why no invoice could be made is written for admins ("the user
      // already owns it"): the customer needs to talk to us.
      if (
        error instanceof CheckoutError ||
        error instanceof ChargeFailedError
      ) {
        logger.warn(
          `A quotation could not be accepted: ${error.message}`,
          logSource,
          "accept",
        );
        return fail(
          res,
          new UserError(
            `We could not make the invoice (${error.message}). Please contact us.`,
            409,
          ),
          "Could not accept the quotation",
        );
      }
      return fail(res, error, "Could not accept the quotation");
    }
  };

  /** Public: body `{ reason? }`. */
  decline = async (req: Request, res: Response) => {
    try {
      const quotation = await quotationService.decline(
        tokenOf(req),
        parseDeclineReason(req.body),
      );
      inBackground("Telling the team", notifyQuotationAnswered(quotation));
      return ok<PublicQuotationOutDto>(
        res,
        "Quotation declined",
        toPublicQuotationOut(quotation),
      );
    } catch (error) {
      return fail(res, error, "Could not decline the quotation");
    }
  };
}
