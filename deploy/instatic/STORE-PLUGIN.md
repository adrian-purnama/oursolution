# OurSolution Online Store

Status (24 December 2026): version 1.0.0 is on the trial site Kelas Nota, where a
test purchase with the owner's Midtrans test keys went through. **Versions 1.1.0
and 1.2.0 are tested on local copies only.** No real money has been taken yet.

New in 1.1.0: payment in a window on the shop's own page, and a choice per
product between "sold once" and "sold again and again".

New in 1.2.0: a product is built from parts, and none is forced. Something to
open, something the owner does, stock, quantity, questions for the buyer, fees,
tags and details. A parcel needs no address; a download can ask for anything.

No new Instatic image is needed: install the ZIP over any earlier version, enter
the Client Key for the payment window, publish once.

One Instatic plugin (id `oursolution.store`) for any customer website: products,
Midtrans payment, and online delivery with an invoice. It lives in the fork at
`examples/plugins/online-store/`; its `README.md` has the full tutorial, how it works, and the
page markup to copy.

## 1. Before it can go on a hosted site

1. **Instatic `1.0.0-fedier.9` on that site.** The table list needs it (see
   section 3). A site made with an older image has to be updated first.
2. A payment with the owner's own Midtrans **test** keys.
3. The site's pages marked up for the store, then published once.
4. A working email connection on the site. Sign-up needs it too.

## 2. How a purchase works

1. The buyer signs in and presses Pay. The browser sends which products, and the
   total it showed.
2. The plugin reads names and prices from the published table, refuses a total
   that differs, and saves the order with a copy of them. Later price changes
   never alter an old order.
3. Midtrans opens in a window on the checkout page, or on its own page when there
   is no Client Key or the window cannot load. The buyer pays straight into the
   shop owner's account.
4. Midtrans sends a notice. The plugin checks the signature, then asks Midtrans
   itself, and compares order number, amount and currency.
5. The purchase opens, once, however often the notice comes. The invoice gets its
   number, and the buyer and the owner each get an email.

Coming back to the site never marks an order paid. If the notice is lost, the
plugin finds the payment when the buyer returns, or in its hourly check.

## 3. Same plugin, different shops

Nothing about a shop is in the code. The owner sets:

| What | Where |
|---|---|
| Test or real payments, Midtrans keys | Plugins → OurSolution Online Store → Settings |
| Table; name, price and "for sale" columns; word for a product | Online Store → Settings → Products |
| Sign-in, checkout, order and purchases pages | Online Store → Settings → Pages |
| Shop name, address, contact, logo, number prefix, footer | Online Store → Settings → Invoice |
| Test buyers, time to pay | Online Store → Settings → Payments |
| Address for sales notices, name field of members | Online Store → Settings → Emails |
| Indonesian or English, and every single text for buyers | Online Store → Settings → Language and texts |
| Wording of the emails | Email → Templates |
| What happens after paying, stock, quantity and every other part of a product | Online Store → Products |
| The shop's own questions, tags and fees | Online Store → Extras |

Rupiah only, because Midtrans is. There is no currency setting.

Columns are kept by their internal id, so renaming a label changes nothing. If
the table or a column disappears, checkout **closes** and the screen says why. It
never guesses a price.

**The table list (choice A2).** Instatic made a plugin name its tables inside the
ZIP. The fork now has an `@owner-granted` marker: the owner picks a table, confirms
with their password, and the plugin may read that table only. It can never
write to it, and system tables cannot be picked.

## 4. Decisions

- **Links and texts first, private files later.** They are kept in the plugin's own
  storage, never in a public table or in Media. Whoever has a link can open it.
- **Emails carry links, not attachments.** Instatic does not let plugins attach files.
- **Buyers sign in before paying.** Access never expires.
- **Nothing is forced.** There is no "physical" or "online" type. Address, shipping
  and tracking are only questions, fees and messages the owner chooses to add.
- **A piece is held when the payment opens** and goes back when the order ends, so
  two buyers cannot pay for the last one. Someone who pays after their time was
  over can still go below zero: the order then says so.
- **The news email carries no message**, only a link: Instatic refuses addresses
  typed into an email. The message is on the order page.
- **Sold once is the standard.** "Again and again" suits a session, a ticket or
  credit: every purchase is a new order with its own invoice.
- **Test mode is for test buyers only.** A test purchase really opens the product,
  so everyone else finds the shop closed. Test purchases open nothing after the
  switch to real payments, and have their own invoice numbers.
- **Refunds are made in Midtrans.** A full one closes the purchase, a partial one is
  only noted. Money returned another way is marked on the order by the owner.
- **A deleted member** leaves the order list. The invoice is kept for the books.
- **Not a tax invoice** (faktur pajak).
- Removing the plugin deletes its orders. There is an export (CSV).

## 5. Midtrans keys

Midtrans separated the Server Key and the Signature Secret Key on 28 October
2026. Both have a field. The second may stay empty while Midtrans shows only one.

The **Client Key** is optional and public: it only opens the payment window. A
secret key entered in its place is never sent to a page, and the screen says so.

Fedier's own `verifySignature` in
`backend/src/modules/payment/midtrans.provider.ts` still checks with the Server
Key. That works until a key is regenerated in Midtrans.

## 6. What was tested, locally

Two shops with the **same ZIP**: a copy of Kelas Nota, and an English shop with
another table, columns and page addresses, set up on its admin screens. Midtrans
was a stand-in on this computer that signs and answers as their documents say.

| Case | Result |
|---|---|
| Changed price in the browser | Refused |
| Fake notice; signed notice without a payment | Refused; opens nothing |
| Four notices at once | One delivery, one invoice number |
| Late notice, after the time to pay | Delivered |
| Wrong amount | Nothing opens, "Needs attention" |
| Lost notice | Found when the buyer returns, and by the hourly check |
| Midtrans not answering | Asks for the notice again, then found |
| Price column removed; table renamed | Checkout closes; keeps selling |
| Another member opening an order or invoice | "Not found" |
| Email server down after payment | Purchase opens, email arrives later |
| Full refund | Purchase closes |
| Member deleted | Gone from the order list, invoice kept |

Buyer pages were walked through in Chrome on desktop and phone size.

Version 1.1.0, on one shop updated from 1.0.0, with Midtrans' real window script:

| Case | Result |
|---|---|
| Update from 1.0.0 | Settings, orders and purchases kept |
| Pay, pay later, close the window, pay again | Right page each time, same payment |
| Window script blocked; window stays empty | The Midtrans page instead (the second after about 15 seconds) |
| Product sold again and again | Two orders, two invoices, no warning |
| Midtrans' sandbox window with a made-up payment | Opens on the page, says "not found" |
| All cases of the first table | Same results |

Version 1.2.0, updated from 1.0.0 and from 1.1.0, on the live site's pages as they
are and on a copy with the new parts, desktop and phone size:

| Case | Result |
|---|---|
| Update with a paid and a waiting order | Everything kept; the waiting one could still be paid |
| Pages that were not changed | Questions and fees appear by themselves |
| Stock, quantity, fee, four questions, tags, details | Bought, on the invoice and on the order |
| Missing answer; quantity above the limit | Refused, nothing opened |
| Five buyers at once for the last piece | One gets it, the others are told |
| Not paid in time | The piece is for sale again |
| Marked as done with a tracking number | On the order page, email sent |
| The README's pieces, copied onto pages | A purchase made with nothing else |

The fork's own type check leaves `examples/` out, so results for the plugin before
1.2.0 did not include one. It is now checked with a config of its own.

**Not tested:** paying inside the window with a real Midtrans account (which ways to
pay still leave the page), and many orders at once on the NAS.

## 7. Later

Sizes and colours with their own stock, discount codes, live courier prices, a
product list filtered by tag, private files with expiring links, guest checkout.

Google sign-in is its own plugin (`examples/plugins/google-login` in the fork). It
needs the next Instatic image.
