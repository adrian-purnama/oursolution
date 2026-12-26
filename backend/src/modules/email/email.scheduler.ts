import { repeat } from "../domain/domain.scheduler";
import { emailService } from "./email.service";

const INTERVAL_MS = 60_000;
const RENEWAL_INTERVAL_MS = 30 * 60_000;

/**
 * Finishes email setups, pauses email whose domain or paid time ran out,
 * and sends invoices and reminders for the next month or year.
 */
export function startEmailSweep(): void {
  repeat("Sweep for customers' email", INTERVAL_MS, () => emailService.sweep());
  repeat("Sweep for email renewals", RENEWAL_INTERVAL_MS, () =>
    emailService.sweepRenewals(),
  );
}
