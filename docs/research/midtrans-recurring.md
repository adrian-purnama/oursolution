# Midtrans recurring payments: research notes

Gathered 2026-12-02 from docs.midtrans.com (the pages were last updated 2025-11 to 2026-05). These notes back the design of auto-renewing subscriptions. Facts marked **unclear** are not settled by the docs. Ask Midtrans support before relying on them.

## Two ways to charge a customer again

| | A. Midtrans Subscription API | B. Saved card / GoPay token, charged by us |
|---|---|---|
| Who schedules | Midtrans (`schedule.interval` day/week/month) | Our scheduler |
| Amount | Fixed IDR, changed with PATCH; takes effect from the next charge | Computed by us for each charge (we can re-convert USD) |
| Order id | Midtrans-made: subscription `name` + 32 digits (**no example in the docs**) | Ours (the `Payment` id), like checkout today |
| Notification | `{transaction, subscription, event_name: "subscription.charge"}` sent to the "Recurring Notification URL". The samples have **no `signature_key` and no `order_id`** | The normal payment notification, which is signed (sha512 of order_id+status_code+gross_amount+serverKey) |
| Retries | Midtrans retries up to 3 times (default hourly), then marks the subscription `inactive` | Ours |
| Methods | `credit_card`, `gopay` | Card one-click token (`initiated_by: "merchant"`, MIT) and GoPay `payment_option_token` |
| Activation | Recurring MID + bank approval (card); GoPay recurring + "No Pin" config | The same recurring MID / one-click activation |

Both need the same first step: a **successful 3-D Secure first payment in Snap** that saves the card as a *one-click* token.

## Getting a reusable card token (Snap)

- In the Snap request, send `credit_card: { secure: true, save_card: true }` and `user_id`. `user_id` must be a stable, opaque value up to 255 characters: not an email or database id, and never shown to the frontend. ([one-click](https://docs.midtrans.com/reference/one-click), [token-storage](https://docs.midtrans.com/reference/token-storage))
- The token is one-click only when **the merchant has a recurring MID** *and* the first payment used **3DS**. Otherwise it is two-click, which needs a CVV on every payment, so it cannot be used for renewals.
- The first payment's notification (and `GET /v2/{order_id}/status`) returns `saved_token_id`, `saved_token_id_expired_at` (the card's expiry date) and `masked_card`. They are present only if the customer ticked "save card" and the payment succeeded.
- Snap also takes a `recurring: { required: true, start_time, interval_unit }` object. If you send it, the Subscription API values must match, or a chargeback may follow ([create-subscription](https://docs.midtrans.com/reference/create-subscription)).
- MIT charge on a saved card: send `credit_card.token_id` with `initiated_by: "merchant"` ([feature-cit-and-mit](https://docs.midtrans.com/reference/feature-cit-and-mit)). **Unclear:** which endpoint the sample uses, and which flag the Subscription API sets on its own charges.

## GoPay tokenization

1. Create the Snap transaction with `gopay: { tokenization: true }`, `user_id` and `enabled_payments: ["gopay"]`. Add `enforce_tokenization: true` to turn off the QRIS fallback.
2. The notification carries `metadata.extra_info.account_id`.
3. Call `GET /v2/pay/account/{account_id}`. The response's `metadata.payment_options[]` has an entry named `GOPAY_WALLET`, whose `.token` is the reusable token. `account_status` is one of PENDING, EXPIRED, ENABLED or DISABLED.
4. To unlink: `DELETE https://app.midtrans.com/snap/v3/users/{user_id}/gopay`.
- GoPay tokenization must be activated by Midtrans **even in sandbox**. GoPay recurring also needs the "Recurring and No Pin" setup. ([gopay-tokenization-1](https://docs.midtrans.com/reference/gopay-tokenization-1), [get-pay-account](https://docs.midtrans.com/reference/get-pay-account))

## Subscription API reference

The OpenAPI examples use the base URL `https://api.sandbox.midtrans.com`. The production base URL is **not stated**; the guess is `https://api.midtrans.com`. Auth is HTTP Basic with the server key.

- `POST /v1/subscriptions` creates a subscription. Fields:
  - `name`: 40 characters max; `- _ ~ .` allowed.
  - `amount`: a string with no decimals.
  - `currency`: `"IDR"` only.
  - `payment_type`: `credit_card` or `gopay`.
  - `token`
  - `schedule`: `{interval, interval_unit: day|week|month, max_interval?, start_time? "yyyy-MM-dd HH:mm:ss Z"}`
  - `retry_schedule?`: `{interval, interval_unit: minute|hour|day, max_interval ≤ 3}`
  - `metadata?`: under 1 KB.
  - `customer_details?`
  - `gopay: {account_id}`: required when `payment_type` is `gopay`.
  - The response has `id`, `status` (active/inactive) and `schedule.next_execution_at`.
- `GET /v1/subscriptions/{id}` returns the same fields, plus `transaction_ids`.
- `POST /v1/subscriptions/{id}/disable`: **does not stop pending retries**.
- `POST /v1/subscriptions/{id}/enable`
- `POST /v1/subscriptions/{id}/cancel`: stops pending retries too. Whether it can be undone is not documented, so treat it as final.
- `PATCH /v1/subscriptions/{id}` can change the amount, the token and `schedule.interval`. It **cannot change the payment method** (disable the subscription and create a new one) or `interval_unit`. Changes apply from the next charge.
- Retries: by default Midtrans retries 3 times, hourly, then sets the subscription to `inactive`. To revive it, PATCH the schedule with a future time.
- Notifications: Midtrans sends one for every attempt, plus a subscription notification once the retry cycle ends or a retry succeeds.

## Notifications in general

- Signature: `SHA512(order_id + status_code + gross_amount + serverKey)` ([handle-notifications](https://docs.midtrans.com/reference/handle-notifications)). For payloads without a signature, Midtrans recommends re-fetching the status with `GET /v2/{order_id|transaction_id}/status`.
- Retries when our endpoint fails: a 500 is retried once, a 503 four times, a 4xx twice, anything else five times. Answer within 5 s (Midtrans times out at 30 s).
- The `Idempotency-Key` header works on POST requests. It is at most 46 characters, its value is remembered for 5 minutes, and it is global across endpoints ([api-headers](https://docs.midtrans.com/reference/api-headers)).

## Open with Midtrans support

1. Turning on a recurring MID / one-click for cards, in sandbox and production.
2. The production base URL for `/v1/subscriptions`.
3. The `order_id` format of Subscription API charges, and whether their notifications are signed.
4. Whether foreign (INTL) cards can be saved as one-click and charged with MIT.
5. GoPay tokenization plus the Recurring/No Pin setup, if GoPay is wanted.
