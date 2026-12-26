/**
 * Which prices a customer sees: "ID" is Indonesia (rupiah), "INTL" is
 * everyone else (US dollars, charged as their rupiah worth). Midtrans
 * charges both.
 */
export const BILLING_REGIONS = ["ID", "INTL"] as const;
export type BillingRegion = (typeof BILLING_REGIONS)[number];

export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Where someone lives, as registrars ask it. Personal data: never logged. */
export interface PostalAddress {
  /** Street and number. */
  address: string;
  city: string;
  province: string;
  postalCode: string;
  /** Two letters, e.g. "ID". */
  country: string;
}

export interface UserInterface {
  email: string;
  /** Missing for an account made with Google that never set a password. */
  hashedPassword?: string;
  /** The linked Google account's id ("sub"). Signs this user in with Google. */
  googleId?: string | null;
  isBlocked: boolean;
  /** "admin" opens the admin area; what a user can use comes from their active products. */
  role: UserRole;
  /** Bumped to invalidate every token issued before the change. */
  tokenVersion?: number;
  /**
   * USERNAME in deployments: from the email, with a number added when
   * another user already has it. Set at the first deploy, then fixed.
   */
  deployUsername?: string | null;
  /** Where the user is billed. Null until chosen: treated as "ID". */
  billingRegion?: BillingRegion | null;
  /**
   * Set at the first checkout: from then on only an admin changes the
   * region, so prices cannot be picked by switching.
   */
  billingRegionLocked?: boolean;
  /**
   * The customer's full name, asked when they set up a website. Personal
   * data: never logged. Missing for users who never gave it.
   */
  fullName?: string | null;
  /** Their phone number in E.164, e.g. "+6281234567890". Never logged. */
  phone?: string | null;
  /** Filled in when they buy a domain. Missing until given. */
  address?: PostalAddress | null;
  createdAt?: Date;
  updatedAt?: Date;
}
