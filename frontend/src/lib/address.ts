/** Mirrors the backend's PostalAddress. */
export type PostalAddress = {
  /** Street and number. */
  address: string
  city: string
  province: string
  postalCode: string
  /** Two letters, e.g. "ID". */
  country: string
}

/** An address ready to edit, with what is known of it filled in. */
export function toPostalAddress(
  known?: Partial<PostalAddress> | null,
): PostalAddress {
  return {
    address: known?.address ?? '',
    city: known?.city ?? '',
    province: known?.province ?? '',
    postalCode: known?.postalCode ?? '',
    country: known?.country ?? 'ID',
  }
}

/** Nothing typed yet; the country alone, picked beforehand, is nothing. */
export function isAddressEmpty({
  address,
  city,
  province,
  postalCode,
}: PostalAddress): boolean {
  return ![address, city, province, postalCode].some((part) => part.trim())
}
