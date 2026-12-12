import { logger } from "../../logger/logger";
import { autoRenewalService } from "./autoRenewal.service";

const SOURCE = "modules/autoRenewal/autoRenewal.scheduler.ts";
/** How often to look for auto-renewals that are due. */
const SWEEP_INTERVAL_MS = 5 * 60_000;

/**
 * Every five minutes, and once now: charges the saved card of
 * auto-renewals that are due, and retries failed ones. A sweep never
 * overlaps the previous one.
 */
export function startAutoRenewalSweep(): void {
  let sweeping = false;
  const sweep = async () => {
    if (sweeping) return;
    sweeping = true;
    try {
      await autoRenewalService.sweep();
    } catch (error) {
      logger.error(
        `Auto-renewal sweep failed: ${error instanceof Error ? error.message : String(error)}`,
        SOURCE,
        "sweep",
      );
    } finally {
      sweeping = false;
    }
  };
  void sweep();
  setInterval(() => void sweep(), SWEEP_INTERVAL_MS).unref();
}
