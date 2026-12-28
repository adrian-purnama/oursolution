import { UserError } from "../../utils/userError";

/** Thrown when an invoice is refused for a reason someone can fix. */
export class CheckoutError extends UserError {
  constructor(message: string) {
    super(message, 409);
  }
}

/** Thrown when the provider refused to charge an invoice it was given. */
export class ChargeFailedError extends UserError {
  constructor(
    readonly paymentId: string,
    readonly reason: string,
  ) {
    super(`Payment failed: ${reason}`, 400);
  }
}
