# Website plugins: plan

Updated 24 December 2026. An admin uploads a plugin once (Admin, Websites,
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
| **Form Alerts** | Planned | Build first |
| **Booking** | Planned | Build after Form Alerts |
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

**One plugin for every kind of booking.** The owner chooses how each thing is booked:

| Type | Visitor picks | For |
|---|---|---|
| By time | Date, time, number of people | Restaurant, barbershop, clinic |
| By night | Check-in and check-out | Hotel room, villa, homestay |

**Payment is optional**, set per service or room:

| Choice | What happens |
|---|---|
| None | Confirmed at once, or after the owner approves |
| Down payment | A fixed amount or a percentage now, the rest on site |
| Full payment | Everything now |

Payment works as in the store, with the owner's own Midtrans account. A slot is
held while the visitor pays, and opens again if they do not pay in time. Two
visitors can never take the last place.

**The owner sets:** services or rooms, opening hours, closed days, how many fit
in one slot, time zone, and the wording for visitors.

**Steps**

1. By time, without payment: free slots, booking list, emails.
2. Down payment and full payment.
3. By night: calendar and price per night.
4. Reminders before the booking.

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
| Can rooms (by night) wait until after booking by time? | Yes, unless a hotel or villa is already waiting |
| Is a down payment returned when a visitor cancels? | The owner writes their own rule, and refunds in Midtrans |
| Which plugins are paid? | Store, Booking and Translation paid; the rest free |
| What happens when a paid plugin's time runs out? | Turn it off, keep its data |

Building images, deploying and changing live sites each need approval first.
