import { CustomAppModel } from "../../models/customApp/customApp.model";

/** True when this product is the one this user pays their custom app with. */
export async function isOwnCustomApp(
  userId: string,
  productId: string,
): Promise<boolean> {
  return Boolean(await CustomAppModel.exists({ userId, productId }));
}

/**
 * Where a user renews a product: its page, or for a custom app, whose
 * product is hidden and has no page, straight to checkout.
 */
export async function renewLink(productId: string): Promise<string> {
  return (await CustomAppModel.exists({ productId }))
    ? `/checkout?productId=${productId}`
    : `/products/${productId}`;
}
