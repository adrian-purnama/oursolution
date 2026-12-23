import type { Types } from "mongoose";

/** One of our plugins on one website, as far as we last knew. */
export interface WebsitePluginStateItem {
  key: string;
  /** Off because the plugin is inactive, so it goes on again with it. */
  paused: boolean;
  /** Why the website could not take the last change, or null. */
  problem: string | null;
}

/**
 * What we remember about the plugins of one website. What it really has is
 * asked of the website; this is for counting and for changes to many.
 */
export interface WebsitePluginStateInterface {
  deploymentId: Types.ObjectId;
  /** Every catalog change up to then is on the website. */
  syncedAt: Date | null;
  items: WebsitePluginStateItem[];
}
