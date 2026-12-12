# ADR 0001: Auto-renewal is charged by us, on a saved card

Status: accepted (2026-12-02)
Research: [docs/research/midtrans-recurring.md](../research/midtrans-recurring.md)

## Context

Since Paddle was removed (commit `2d9c424`), every period is a one-off Midtrans Snap payment. Users get a reminder before expiry and pay again by hand. We want subscriptions that renew automatically.

Midtrans offers two ways to charge a customer again:

- **Subscription API.** Midtrans schedules and retries the charges. The amount is fixed in IDR, and Midtrans makes up its own order ids. Its charge notifications carry no `signature_key`.
- **A saved one-click card token that we charge ourselves.** The charge is merchant-initiated (MIT).

Both need Midtrans to enable a recurring MID. Both need a first payment made in Snap with 3-D Secure that saves the card.

## Decision

**We charge saved cards ourselves.** Each renewal is an ordinary `Payment`. It has our own order id, so the existing pieces carry it unchanged: the signed notification, the minute poll, and the idempotent `paymentService.grant`.

### Terms

- **Saved card**: one per user. It holds the Midtrans `saved_token_id`, `masked_card`, and the token's expiry. It also holds an opaque `midtransUserId`, which we send to Snap as `user_id`. That id is random, stays server-side only, and is never an email or a database id. The saved card comes from the notification or status of a paid Snap payment that had `save_card: true`. A later save replaces it.
- **Auto-renewal**: one per user per subscription product. Its states:
  - `active`: renewals run.
  - `off`: the user or an admin turned it off.
  - `failed`: retries ran out.

  It keeps the **variant to renew with**, `nextChargeAt`, the attempt count and the last failure.
- **Renewal payment**: a `Payment` with `source: "renewal"` (this reuses a legacy value) and `renewalId`. It has one line: one period of the renewal's variant, `placement: "after"`.

### Rules

1. **Opting in.** Opt-in is per product, at checkout. Ticking "renew automatically" on any line limits that Snap payment to cards. The Snap request then gets `credit_card: { secure: true, save_card: true }` and `user_id`. When the payment is granted and a saved card exists, the ticked products get an `active` auto-renewal.
2. **Methods.** Cards only. GoPay tokenization is left for later and would sit behind the same seam.
3. **Timing.** `nextChargeAt` is 3 days before the end of the user's last period of that product, also when a gap comes before that period. A product sold for less than 6 days at a time is charged halfway through its period instead, with the tries closer together, so a paid renewal is never due again at once. A paid renewal appends one period after it, and `nextChargeAt` moves forward with it. Time bought by hand also pushes `nextChargeAt` later.
4. **Price.** Each renewal is priced like a fresh checkout of the variant to renew with. INTL users get the current `priceUsdCents`, converted at that day's rate, with `usdQuote` stored on the payment. ID users get `priceIdr`.
5. **Charging.** We use a Core API charge (`POST /v2/charge`) on the saved token with `initiated_by: "merchant"`. The order id and the `Idempotency-Key` are both the `Payment` id. A sweep claims an auto-renewal atomically (`claimedAt`) before charging it, so two sweeps never charge the same one. No new charge goes out while the last renewal payment is still pending. The time a renewal adds pushes the next charge date later, so a paid renewal is never charged twice. The sweep reads the last renewal from the payments themselves. It counts as pending while Midtrans gave no clear answer (timeout, 5xx), while the fraud check holds it, and while it is paid but its time was not added yet. The user cannot cancel such a payment.
6. **Failures.** We try up to 3 times, a day apart: 3, 2 and 1 days before the period ends. The first failure emails the user with a "pay now / update card" link. After the third failure the auto-renewal becomes `failed`. An unanswered charge that turns out not to have gone through counts as a failure. If the time ends before a renewal was tried, the user is told too. Paying by hand clears the count. Access ends when the paid time ends, and the normal expiry reminder takes over.
7. **Changes.**
   - Users can turn auto-renewal off and back on.
   - They can change the variant to renew with, which applies from the next renewal.
   - They can upgrade now. This uses `switchNow`, and the charge goes to the saved card as a `placement: "now"` payment.
   - They can update the card by buying a period through Snap with auto-renew ticked. That saves the new card in place of the old one.
  - They can remove the saved card. Every auto-renewal then turns off.
  - A variant to renew with of `null` means the variant the user is on. Opting in at checkout sets it to `null`, so a later upgrade by hand is what renews.
  - Auto-renewal can only be turned on for a subscription that has time left. When it is due already, the page asks before turning it on, as the card is charged within minutes.
  - Without a saved card, a renewal fails at once with no retries.
8. **Expiry notices.** While an auto-renewal is `active`, the expiry reminder says "renews automatically on …" instead of "renew now".
9. **Admin.** Admins see each user's auto-renewals (card mask, next charge, failures) and a global list. They can turn an auto-renewal off, or retry a failed charge now. They cannot turn on one that is off: only the user can.

## Consequences

- No new provider callbacks: Midtrans signs the renewal notifications, and the poll covers any that get lost.
- We own the schedule, the retries and the price, so INTL can be re-converted on every renewal.
- We store a card token. It is a Midtrans reference, not a card number. It is still sensitive: it never goes to the frontend, and the logs mask it.

## Risks and open questions

- **Midtrans activation.** Nothing works in production until Midtrans enables a recurring MID / one-click. Sandbox behaviour is not documented.
- **One-click or two-click.** If the token was saved as two-click (no recurring MID, or no 3DS), the first MIT charge fails. We treat that like any other failure.
- **The MIT charge request.** The body we send matches the sample in [the docs](https://docs.midtrans.com/reference/feature-cit-and-mit) (checked 2026-12-12): `credit_card: { token_id, initiated_by: "merchant" }`. The docs do not show it with a saved token. It has **not been run in sandbox yet**.
- **The customer can decline to save the card.** Snap shows its own "save card" option. If they leave it off, the payment succeeds but no card is saved, and auto-renewal does not start.
- **Foreign cards.** It is not confirmed that foreign cards can be saved as one-click.
