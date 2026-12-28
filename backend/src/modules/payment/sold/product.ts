import { Types } from "mongoose";
import type {
  AdminInvoiceLineInDto,
  CheckoutItemInDto,
  CheckoutLineOutDto,
  CheckoutSwitchOutDto,
} from "../../../dto/payment.dto";
import type {
  CheckoutPlacement,
  PaymentItem,
} from "../../../models/payment/payment.interface";
import { FIRST_SLOT, slotOf, type Slot } from "../../../utils/slot";
import {
  isWebsite,
  toProductSummary,
  type productService,
} from "../../product/product.service";
import {
  lineName,
  variantIdOf,
  variantOf,
  variantsOf,
} from "../../product/product.variants";
import { AlreadyOwnedError } from "../../purchase/purchase.service";
import { PlanScheduleError } from "../../userProduct/userProduct.planner";
import {
  clampQuantity,
  discounted,
  lineAmount,
  lineDetail,
  MAX_CHECKOUT_LINES,
  maxQuantity,
  mergeDuplicateItems,
  offeredPlans,
  planDiscount,
} from "../checkout.rules";
import { NO_DOLLAR_RATE, usdCentsToIdr } from "../exchangeRate";
import { CheckoutError } from "../payment.errors";
import type { PaymentDeps } from "../payment.types";
import {
  invoiceLine,
  rupiahPriceFor,
  type Buyer,
  type Grant,
  type InvoiceLine,
  type Offer,
  type SoldItem,
} from "./sold.types";

const DAY_MS = 24 * 60 * 60 * 1000;

type Product = Awaited<ReturnType<typeof productService.get>>;
type Variant = ReturnType<typeof variantOf>;
/** One of the user's websites, by its number and name. */
type Site = { slot: Slot; name: string };
/** An unpaid invoice that already has a product on it. */
type Held = { invoiceNumber: string; productId: string };

export type ProductOffer = Offer<CheckoutLineOutDto> & { product: Product };

/** What is about to be added to what a user has. */
type Addition = {
  product: Product;
  /** Null for a one-time product, and when there is no such variant. */
  variant: Variant;
  /** Website products only: null when the user has no such website. */
  site: Site | null;
  /** Subscription only: days of one period. */
  durationDays: number | null;
  quantity: number;
  placement: CheckoutPlacement;
  held: Held[];
  /** An admin reads why it is refused, not the user themselves. */
  isByAdmin?: boolean;
};

/** Why this product can be sold to nobody like this, or null. */
function brokenBecause({ product, variant, site }: Addition): string | null {
  if (product.deletedAt) return "No longer available";
  if (isWebsite(product) && !site) {
    return "Set up the website first, then pay for it there";
  }
  if (product.kind === "subscription" && !variant) {
    return "This variant is no longer available: choose another";
  }
  return null;
}

/**
 * Whether it can be added to what the user has: the same for a checkout, a
 * renewal and an invoice an admin makes. `switch`: what starting now does.
 */
async function tryAdding(
  deps: PaymentDeps,
  { userId, now }: Buyer,
  addition: Addition,
): Promise<{ problem: string | null; switch: CheckoutSwitchOutDto | null }> {
  const { product, variant, durationDays, quantity, placement } = addition;
  const productId = product.id as string;
  const no = (problem: string | null) => ({ problem, switch: null });

  if (product.kind !== "subscription") {
    if (await deps.purchases.owns(userId, productId)) {
      return no(
        addition.isByAdmin
          ? "the user already owns it"
          : "You already own this",
      );
    }
    const held = addition.held.find((other) => other.productId === productId);
    return no(
      held
        ? `Already in unpaid invoice ${held.invoiceNumber}: pay or cancel it first`
        : null,
    );
  }
  if (!durationDays || !variant) {
    return no("This subscription has no duration set");
  }
  const slot = addition.site?.slot ?? FIRST_SLOT;
  try {
    if (placement === "now") {
      const plan = await deps.userProducts.planSwitchFor(
        userId,
        product,
        variant.id,
        durationDays * quantity,
        now,
        slot,
      );
      return {
        problem: null,
        switch: {
          creditIdr: plan.creditIdr,
          bonusDays: Math.round((plan.bonusMs / DAY_MS) * 10) / 10,
          endsAt: plan.endsAt.toISOString(),
        },
      };
    }
    await deps.userProducts.planAppendFor(
      userId,
      productId,
      { kind: "days", days: durationDays },
      now,
      slot,
    );
    return no(null);
  } catch (error) {
    if (!(error instanceof PlanScheduleError)) throw error;
    return no(error.message);
  }
}

/** What a product costs this buyer, as shown and as charged in rupiah. */
function priceOf(
  buyer: Buyer,
  product: Product,
  variant: Variant,
  quantity: number,
  isCustomApp: boolean,
) {
  const isSubscription = product.kind === "subscription";
  const isAbroad = buyer.region === "INTL";
  const storeIdr = variant?.priceIdr ?? product.priceIdr;
  const storeUsd =
    (isSubscription ? variant?.priceUsdCents : product.priceUsdCents) ?? null;
  // A custom app is priced in rupiah for its one customer, wherever they
  // are: abroad, dollars only show what that is worth.
  const isRupiahOnly = isAbroad && isCustomApp && storeUsd === null;

  const plans = isSubscription ? offeredPlans(product.periodPlans) : [];
  const discountPercent = planDiscount(plans, quantity);
  const listPrice = !isAbroad
    ? storeIdr
    : isRupiahOnly && buyer.rate
      ? rupiahPriceFor(buyer, storeIdr).price
      : (storeUsd ?? 0);
  const unitPrice = discounted(listPrice, discountPercent);
  const inRupiah = (shown: number, own: number) =>
    !isAbroad || isRupiahOnly ? own : usdCentsToIdr(shown, buyer.rate ?? 0);
  return {
    plans,
    discountPercent,
    listPrice,
    unitPrice,
    listPriceIdr: inRupiah(listPrice, storeIdr),
    unitPriceIdr: inRupiah(unitPrice, discounted(storeIdr, discountPercent)),
    problem: !isAbroad
      ? null
      : storeUsd === null && !isRupiahOnly
        ? "Not available outside Indonesia yet"
        : buyer.rate === null
          ? NO_DOLLAR_RATE
          : null,
  };
}

/** Every variant the line could be switched to, priced for this buyer. */
function variantOptions(
  { region }: Buyer,
  product: Product,
): CheckoutLineOutDto["variants"] {
  if (product.kind !== "subscription") return [];
  return variantsOf(product).flatMap((option) => {
    const price = region === "INTL" ? option.priceUsdCents : option.priceIdr;
    // Outside Indonesia, only variants with a USD price are sold.
    if (price === null) return [];
    const { id, name, specs, durationDays } = option;
    return [{ id, name, specs, unitPrice: price, durationDays }];
  });
}

/** Prices the products on a checkout now, saying what stops each. */
export async function offerProducts(
  deps: PaymentDeps,
  buyer: Buyer,
  items: CheckoutItemInDto[],
): Promise<ProductOffer[]> {
  const wanted: { item: CheckoutItemInDto; product: Product }[] = [];
  for (const item of mergeDuplicateItems(items).slice(0, MAX_CHECKOUT_LINES)) {
    try {
      wanted.push({ item, product: await deps.products.get(item.productId) });
    } catch {
      // Gone for good: nothing to show or buy.
    }
  }
  // The user's own unpaid checkouts do not block: a new checkout voids
  // them. An invoice an admin made does.
  const held = await deps.store.pendingHolding(
    buyer.userId,
    wanted
      .filter(({ product }) => product.kind === "oneTime")
      .map(({ product }) => product.id as string),
    buyer.now,
    ["admin"],
  );
  const offers: ProductOffer[] = [];
  for (const { item, product } of wanted) {
    offers.push(await offerProduct(deps, buyer, item, product, held));
  }
  await refuseOtherTemplates(deps, buyer.userId, offers);
  return offers;
}

async function offerProduct(
  deps: PaymentDeps,
  buyer: Buyer,
  item: CheckoutItemInDto,
  product: Product,
  held: Held[],
): Promise<ProductOffer> {
  const { userId, now } = buyer;
  const productId = product.id as string;
  const isSubscription = product.kind === "subscription";
  // Only website products have more than one per user.
  const slot = isWebsite(product) ? slotOf(item.slot) : FIRST_SLOT;
  const siteName = isWebsite(product)
    ? await deps.websiteName?.(userId, productId, slot)
    : null;
  const site = siteName ? { slot, name: siteName } : null;
  // No variant named: extend the one the user is on, else the base.
  const variant = isSubscription
    ? variantOf(
        product,
        item.variantId ??
          (await deps.userProducts.latestVariantOf(
            userId,
            productId,
            now,
            slot,
          )),
      )
    : null;
  const isCustomApp =
    !product.showOnPricingPage &&
    ((await deps.isOwnCustomApp?.(userId, productId)) ?? false);
  const quantity = clampQuantity(product.kind, item.quantity);
  const placement = item.placement ?? "after";
  const durationDays = isSubscription
    ? (variant?.durationDays ?? product.durationDays)
    : null;
  const price = priceOf(buyer, product, variant, quantity, isCustomApp);
  const { unitPrice, listPrice, discountPercent, plans } = price;

  const addition: Addition = {
    product,
    variant,
    site,
    durationDays,
    quantity,
    placement,
    held,
  };
  const isOpenToThem = async () =>
    product.showOnPricingPage ||
    (isSubscription &&
      (isCustomApp ||
        (await deps.userProducts.hasHadPeriod(userId, productId, slot))));
  const refused =
    brokenBecause(addition) ??
    price.problem ??
    ((await isOpenToThem()) ? null : "Not available for checkout");
  const added = refused
    ? { problem: refused, switch: null }
    : await tryAdding(deps, buyer, addition);

  const applyVariant = isSubscription ? (item.applyVariant ?? "auto") : null;
  return {
    product,
    label: product.name,
    out: {
      product: toProductSummary(product),
      unitPrice,
      listPrice,
      discountPercent,
      plans: plans.map((plan) => ({
        periods: plan.periods,
        discountPercent: plan.discountPercent,
      })),
      quantity,
      maxQuantity: maxQuantity(product.kind),
      durationDays,
      amount: lineAmount(unitPrice, quantity),
      variant: variant ? { id: variant.id, name: variant.name } : null,
      variants: variantOptions(buyer, product),
      applyVariant,
      placement: isSubscription ? placement : null,
      switch: added.switch,
      site,
      problem: added.problem,
    },
    shown: {
      name: product.name,
      unitPrice,
      listPrice,
      discountPercent,
      quantity,
    },
    line: invoiceLine({
      kind: product.kind,
      productId,
      name: lineName(product, variant),
      // Which website it pays for, on the invoice too.
      description: lineDetail(site?.name, null),
      slot: site?.slot ?? null,
      unitPrice: price.unitPriceIdr,
      listPrice: discountPercent ? price.listPriceIdr : null,
      discountPercent: discountPercent || null,
      quantity,
      durationDays,
      variantId: variant?.id ?? null,
      applyVariant,
      placement: isSubscription ? placement : null,
      autoRenew: isSubscription && item.autoRenew === true,
    }),
  };
}

/**
 * A template bought together with a new website must be the one chosen for
 * it. A page opened before the choice changed would sell the old one.
 */
async function refuseOtherTemplates(
  deps: PaymentDeps,
  userId: string,
  offers: ProductOffer[],
): Promise<void> {
  const templates = offers.filter(({ product }) => product.template);
  if (templates.length === 0) return;
  const choices: (string | null)[] = [];
  for (const { out, product } of offers) {
    if (!out.site) continue;
    const choice = await deps.newWebsiteTemplate?.(
      userId,
      product.id as string,
      slotOf(out.site.slot),
    );
    if (choice) choices.push(choice.templateId);
  }
  if (choices.length === 0) return;
  for (const { out } of templates) {
    if (!out.problem && !choices.includes(out.product.id)) {
      out.problem =
        "Not the template chosen for this website: choose it in the Template step first";
    }
  }
}

/**
 * Which of the user's websites an invoice line is for. Without a choice it is
 * the one they are setting up, or a new one: never one that runs, and never
 * none, or they would pay for time nobody can use.
 */
async function websiteToBill(
  deps: PaymentDeps,
  userId: string,
  product: Product,
  chosen: Slot | null,
): Promise<Site> {
  const productId = product.id as string;
  const slot =
    chosen ?? (await deps.reserveWebsite?.(userId, productId)) ?? null;
  const name =
    slot === null ? null : await deps.websiteName?.(userId, productId, slot);
  if (slot === null || !name) {
    throw new CheckoutError(`${product.name}: the user has no such website`);
  }
  return { slot, name };
}

/**
 * A product on an invoice an admin makes: at the store price or another one,
 * and open to anyone. Its time goes after what the user has, and a new
 * variant applies by itself.
 */
export async function billProduct(
  deps: PaymentDeps,
  buyer: Buyer,
  line: Extract<AdminInvoiceLineInDto, { type: "product" }>,
  held: Held[],
): Promise<InvoiceLine> {
  let product: Product;
  try {
    product = await deps.products.get(line.productId);
  } catch {
    throw new CheckoutError("A product on the invoice no longer exists");
  }
  const isSubscription = product.kind === "subscription";
  const variant = isSubscription
    ? variantOf(product, line.variantId ?? null)
    : null;
  const addition: Addition = {
    product,
    variant,
    site:
      isWebsite(product) && !product.deletedAt
        ? await websiteToBill(deps, buyer.userId, product, line.slot ?? null)
        : null,
    durationDays: isSubscription
      ? (line.promised?.durationDays ?? variant?.durationDays ?? null)
      : null,
    quantity: clampQuantity(product.kind, line.quantity),
    placement: "after",
    held,
    isByAdmin: true,
  };
  const problem =
    brokenBecause(addition) ?? (await tryAdding(deps, buyer, addition)).problem;
  if (problem) throw new CheckoutError(`${product.name}: ${problem}`);

  const { site, quantity, durationDays } = addition;
  return invoiceLine({
    kind: product.kind,
    productId: product.id as string,
    name: line.promised?.name ?? lineName(product, variant),
    description: lineDetail(site?.name, line.description),
    slot: site?.slot ?? null,
    unitPrice: line.unitPriceIdr ?? variant?.priceIdr ?? product.priceIdr,
    quantity,
    discount: line.discount,
    durationDays,
    variantId: variant?.id ?? null,
    applyVariant: isSubscription ? "auto" : null,
    placement: isSubscription ? "after" : null,
  });
}

/** Adds the periods a line paid for, but for those it already added. */
async function grantTime(
  item: PaymentItem,
  { deps, paymentId, userId, now }: Grant,
): Promise<{ item: PaymentItem; note: string | null }> {
  const { store, userProducts, products } = deps;
  const productId = String(item.productId);
  const slot = slotOf(item.slot);
  const periodIds = await store.periodIdsFrom(paymentId, productId, slot);
  const origin = { source: "checkout" as const, paymentId };
  const variant = {
    variantId: variantIdOf(item.variantId),
    applyVariant: item.applyVariant ?? "auto",
    discountPercent: item.discountPercent ?? 0,
  };
  const days = item.durationDays ?? 1;
  let note: string | null = null;
  try {
    if (item.placement === "now") {
      // One period for every unit bought, worked out as of now.
      if (periodIds.length === 0) {
        periodIds.push(
          await userProducts.switchNow(
            userId,
            await products.get(productId),
            days * item.quantity,
            origin,
            variant,
            now,
            slot,
          ),
        );
      }
    } else {
      while (periodIds.length < item.quantity) {
        const plan = await userProducts.planAppendFor(
          userId,
          productId,
          { kind: "days", days },
          now,
          slot,
        );
        periodIds.push(
          await userProducts.grant(
            userId,
            productId,
            plan,
            origin,
            variant,
            slot,
          ),
        );
      }
    }
  } catch (error) {
    if (!(error instanceof PlanScheduleError)) throw error;
    note = `${item.name}: granted ${periodIds.length} of ${item.quantity} periods (${error.message})`;
  }
  return {
    item: { ...item, periodIds: periodIds.map((id) => new Types.ObjectId(id)) },
    note,
  };
}

/** Makes a one-time product the user's own, once. */
async function grantOwnership(
  item: PaymentItem,
  { deps, paymentId, userId }: Grant,
): Promise<{ item: PaymentItem; note: string | null }> {
  const productId = String(item.productId);
  const owned = await deps.store.purchaseOf(userId, productId);
  const withPurchase = (id: string) => ({
    item: { ...item, purchaseId: new Types.ObjectId(id) },
    note: null,
  });
  const notAgain = {
    item: { ...item, purchaseId: null },
    note: `${item.name}: already owned, so not granted again`,
  };
  if (owned) {
    return owned.paymentId === paymentId ? withPurchase(owned.id) : notAgain;
  }
  try {
    return withPurchase(
      await deps.purchases.grant(userId, productId, {
        source: "checkout",
        paymentId,
      }),
    );
  } catch (error) {
    if (!(error instanceof AlreadyOwnedError)) throw error;
    return notAgain;
  }
}

/** Only lines for a website say which one. */
function isWebsiteLine(item: PaymentItem): boolean {
  return item.slot !== null && item.slot !== undefined;
}

/**
 * A product from the store: time on a subscription (a website is one, with a
 * number for which of the user's websites), or something owned for good.
 */
export const storeProduct: SoldItem = {
  keyOf: (item) =>
    item.productId && productKey(String(item.productId), slotOf(item.slot)),
  chargeNameOf: (line) =>
    line.durationDays === null
      ? line.name
      : `${line.name} (${line.durationDays} days)`,
  async grant(item, grant) {
    // Some of the oldest invoices have lost their product.
    if (!item.productId) return { item, note: null };
    return item.kind === "subscription"
      ? grantTime(item, grant)
      : grantOwnership(item, grant);
  },
  afterPaid(item) {
    // Not granted, e.g. already owned: the team looks at it.
    if (item.periodIds.length === 0 && !item.purchaseId) return null;
    return isWebsiteLine(item)
      ? "Your website is paid. If you have not turned it on yet, you can do so from your dashboard."
      : `${item.name} is now active.`;
  },
  async goesWithWebsite(item, deps) {
    if (item.kind !== "oneTime" || !item.productId) return false;
    return Boolean((await deps.products.get(String(item.productId))).template);
  },
};

/** The key of a product's lines; a website product has one per website. */
export function productKey(productId: string, slot: Slot = FIRST_SLOT): string {
  return `${productId}:${slot}`;
}
