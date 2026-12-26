import type { Types } from "mongoose";

/** Largest plugin ZIP we take. Instatic itself allows 64 MB. */
export const MAX_PLUGIN_FILE_BYTES = 20 * 1024 * 1024;

/**
 * A plugin we can put on customers' websites. One version of each: uploading
 * a new ZIP replaces it, and websites keep theirs until it is rolled out.
 */
export interface WebsitePluginInterface {
  /** The plugin's own id from its plugin.json, such as "fedier.umami". */
  key: string;
  /** From the first ZIP; an admin may reword both, and newer ZIPs keep it. */
  name: string;
  description: string;
  /** A public file (see buckets/publicBucket), or null. */
  image: Types.ObjectId | null;
  /** Inactive: nobody can add it, and it is off on every website. */
  isActive: boolean;
  /** Private: customers only see it on websites an admin assigned it to. */
  isPrivate: boolean;
  /** Websites with an older version are updated to this one. */
  rolledOut: boolean;
  /** The last change websites must follow; null when there was none. */
  changedAt: Date | null;
  /** Deleted: kept without its files until every website has removed it. */
  deletedAt: Date | null;
  version: string;
  /** Exactly what the ZIP asks for, approved by the admin who uploaded it. */
  permissions: string[];
  /** Outside addresses it may contact or load scripts from. */
  hosts: string[];
  hasSettings: boolean;
  file: { fileId: Types.ObjectId; name: string; sizeBytes: number };
  createdAt?: Date;
  updatedAt?: Date;
}
