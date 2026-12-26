import { websitePluginSync } from "./websitePlugin.sync";

const SWEEP_INTERVAL_MS = 5 * 60_000;

/** Every few minutes, and once now: plugin changes some website missed. */
export function startWebsitePluginSweep(): void {
  websitePluginSync.soon();
  setInterval(() => websitePluginSync.soon(), SWEEP_INTERVAL_MS).unref();
}
