# Website plugins: plan

Updated 25 December 2026. An admin uploads a plugin once (Admin, Websites,
Plugins). Customers then add it from their website's Plugins tab.

## Rules for every plugin

- One plugin works for every customer. Nothing about one customer in the code.
- Nothing is forced: the owner turns on only what they need.
- Clean screens, and a detailed tutorial in the plugin's README.
- Owners type their own keys. Payments go straight to them, never through Fedier.
- Only our own plugins go in the catalog.

## Overview

| Plugin | State | Next step |
|---|---|---|
| Online Store | 1.0.0 on the trial site, 1.2.0 tested locally | Put 1.2.0 on the trial site |
| Form Alerts | Built and tested locally | Try it with a real Telegram bot, then put it on the trial site |
| Booking | 1.0.0 built and tested locally | Try a Midtrans test payment on the trial site |
| Website Analytics (Umami) | Works, code pasted by hand | Automatic setup, numbers in Fedier |
| Translation | Works, with AI help | None |
| Google login | 1.2.0 (setup steps behind an ⓘ) built and tested locally; an older version on the trial site | Move the site to image `1.0.0-fedier.11` (pushed), upload 1.2.0 |
| Google Analytics | Not built | Build together with cookie consent |
| Spam protection | Not built | Mostly settings, see below |

The store has its own page: [STORE-PLUGIN.md](STORE-PLUGIN.md).

## 1. Form Alerts

**A new row in a table sends the admin an email.**

The owner picks:

- one or more tables, whether a form fills them or not;
- the email address that gets the alerts.

The email says which table has a new entry, with a button to open the admin.

**Limits**

- The email does not show the full entry. Instatic refuses email addresses and
  web links in the text a plugin sends.
- One address gets at most 20 emails an hour, so many entries at once are
  grouped into one email.
- The site needs a working email connection.

**Test first:** that one plugin hears new rows from several picked tables, both
from a form and typed in the admin.

Not included: an automatic reply to the person who filled in the form.

## 2. Booking

**Built, 1.0.0, tested locally.** Visitors book a place on a map the owner draws
(tables, rooms, courts), by time or by night. The tutorial is in the plugin's
README.

| Choice | How it works |
|---|---|
| Payment, per place | None, a down payment (amount or percentage) or the full price, by the owner's own Midtrans account |
| Timers | One while the visitor pays, one per place while they are there. The owner starts, extends and ends it |
| Sign-in | The owner decides whether guests can book |
| Approval | Per place without a payment: the owner says yes first |

A place is held while the visitor pays, and opens again if they do not pay in
time. Two visitors can never get the same place.

**Not included yet:** prices per weekday or season, a PDF invoice, automatic
refunds, visits without an end time.

**Better with `TRUSTED_PROXY_CIDRS`** (see below): until sites see each visitor's
real address, all guests share one limit of 60 bookings in ten minutes.

## 3. Finish what is started

- **Umami:** Fedier adds each website to our Umami server by itself, and shows
  the visitor numbers on the website page.
- **Spam protection:** make sites see each visitor's real address
  (`TRUSTED_PROXY_CIDRS`), then add a CAPTCHA to Instatic. A plugin cannot block
  a form entry, because it hears of it only after it is saved.
- **Catalog:** prices, choosing plugins in the setup wizard, and installing them
  again after a website is erased.
- **Known gap:** a customer can turn a plugin we made inactive back on in
  Instatic's own admin, until the next change to the catalog.

## Later, if customers ask

Reviews with stars, promo bar and popup, sitemap and search checks. Discount
codes, courier prices and sizes belong in the store, not in new plugins.

## Still to decide

| Question | Suggestion |
|---|---|
| Which plugins are paid? | Store, Booking and Translation paid; the rest free |
| What happens when a paid plugin's time runs out? | Turn it off, keep its data |

Building images, deploying and changing live sites each need approval first.
