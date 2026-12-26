import { logger } from "../../logger/logger";
import { domainService } from "./domain.service";

const SOURCE = "modules/domain/domain.scheduler.ts";
/** How often connected domains are looked at. */
const ACTIVATION_INTERVAL_MS = 60_000;
/** How often renewals are looked at. */
const RENEWAL_INTERVAL_MS = 30 * 60_000;

/** Runs `pass` now and every `interval`, never two at once. */
export function repeat(
  label: string,
  interval: number,
  pass: () => Promise<void>,
): void {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await pass();
    } catch (error) {
      logger.error(
        `${label} failed: ${error instanceof Error ? error.message : String(error)}`,
        SOURCE,
        "repeat",
      );
    } finally {
      running = false;
    }
  };
  void run();
  setInterval(() => void run(), interval).unref();
}

/**
 * Moves websites to the domains that are ready, and sends renewal invoices,
 * reminders and warnings.
 */
export function startDomainSweeps(): void {
  repeat("Sweep for connected domains", ACTIVATION_INTERVAL_MS, () =>
    domainService.advanceAll(),
  );
  repeat("Sweep for domain renewals", RENEWAL_INTERVAL_MS, () =>
    domainService.sweepRenewals(),
  );
}
