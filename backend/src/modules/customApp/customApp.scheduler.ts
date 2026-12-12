import { logger } from "../../logger/logger";
import { customAppService } from "./customApp.service";

const SOURCE = "modules/customApp/customApp.scheduler.ts";
/** How often to look for custom apps that are on but not paid. */
const SWEEP_INTERVAL_MS = 5 * 60_000;

/**
 * Every five minutes, and once now: turns off custom apps that are not
 * paid. A sweep never overlaps the previous one.
 */
export function startCustomAppSweep(): void {
  let sweeping = false;
  const sweep = async () => {
    if (sweeping) return;
    sweeping = true;
    try {
      await customAppService.turnOffUnpaid();
    } catch (error) {
      logger.error(
        `Custom app sweep failed: ${error instanceof Error ? error.message : String(error)}`,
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
