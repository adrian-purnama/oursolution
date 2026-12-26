# Instatic website

A customer's own website, on our fork of Instatic
(`ghcr.io/adrian-purnama/instatic`, Our Solution branding). Customers buy it
through the website wizard (`/websites/new`) and manage it on
`/dashboard/websites/<productId>?slot=<n>`. A customer can have several
websites; each is paid for on its own.

## Before the first sale

1. Set `DEPLOY_SECRET` in the backend `.env` (32+ random characters, e.g.
   `openssl rand -hex 32`). It makes each site's Manager API token
   (`${SECRET}`). Optionally set `SITE_OWNER_EMAIL` (default
   `sites@<DEPLOY_DOMAIN>`).
2. The image is `ghcr.io/adrian-purnama/instatic:1.0.0-fedier.11`, built from
   fork commit `e646ed21`, and pinned by digest in `product.json`. A new fork
   image means a new tag in `docker-compose.yml`, `product.json`, the live
   Website product, `deploy/template-renderer` and the main `docker-compose.yml`.
3. Create the product from `product.json`: send it as the body of
   `POST /admin/products`, or copy its fields into admin → Products → New
   and tick "Website hosting". Its Dokploy project (`bJG5wSIGpEv4zTKU9xjqk`,
   as for the other hosted products) and prices (Rp50.000 / $9 per 30
   days) are filled in. Only one product can host websites: the website
   wizard sells that one.

## What a deploy does

`check` → `dokploy` → `route` → **`siteSetup`** → `ready`.

`siteSetup` calls `POST /_instatic/manager/v1/bootstrap` on the site's
public address, `https://${ADDRESS}.<DEPLOY_DOMAIN>`, right after it is
routed: the same from production and from a development machine. It creates
the site, our Owner account (no password: admins open it with a one-time
link from the customer's deployment), the `customer` role (everything but
installing plugins) and the customer's invitation, which Fedier emails.
Nobody can claim the site in the seconds before: the public setup form is
off (`INSTATIC_PUBLIC_SETUP=off`) and the Manager API answers 404 without
the site's token. If Cloudflare blocks server requests to
`/_instatic/manager` (bot protection), the step says so: allow that path.

## Data

`/mnt/nas-sda/instatic/<site>/`: `data/` (SQLite in WAL mode, plus the
Manager API's snapshots), `uploads/` and `secrets/secret_key` (the site's
`INSTATIC_SECRET_KEY`, made on the first start). The NAS was chosen on
purpose; watch for SQLite locking errors there.

## Several websites per customer

Each website is a deployment with a `slot` (0 for the first). `${SITE}` is
the username for the first, then `<username>-2`, `-3`… (usernames are
letters and digits only, so this never matches another customer's), and
the name and data folders use it; a website product may not use
`${USERNAME}` at all. `${SECRET}` is per website; the first keeps the
one it had before websites were numbered.

- The wizard starts with `POST /me/deployments/websites`: the customer's
  unfinished website (never turned on, paid or not), or a new draft in
  their next free slot. The draft's name is fixed from then on.
- Paying names the website: checkout lines carry `slot`, and the time goes
  to that website only. Renewing on the saved card is per website too.
- A draft nobody paid for or turned on is deleted after 30 days (the
  deployment sweep); its name is free again.
- A website whose time ran out is turned off and keeps its data, like any
  other service.

## Addresses

`${ADDRESS}` is the website's subdomain: `web-<site>` until the customer
chooses one (`kopisenja`), in the wizard's Domain step or the website's
Domains tab. Only the domain and `PUBLIC_ORIGIN` use it, never the name or
folders, so a change moves no data. Rules are in
`backend/src/utils/websiteAddress.ts`:

- Free to change until the website is first turned on. Then once per 24
  hours for the customer; admins any time (the deployment's Overview tab).
- A running website is redeployed onto the new address: Dokploy's domain and
  `PUBLIC_ORIGIN` change (the site refuses sign-ins on any other address),
  then the Cloudflare route. The old address stops, and is held 7 days for
  that customer.
- On the customer's own domain, the free address keeps working too. `${ORIGINS}`
  lists both, the own domain first: the site takes forms and sign-ins on every
  address in it, and makes its links with the first.
- Reserved words, names starting with `web-`, names another product's
  subdomain could give (`n8n-…`), and hosts already in Cloudflare are refused.

The live Website product must have the subdomain `${ADDRESS}` and this
folder's compose file (`PUBLIC_ORIGIN=${ORIGINS}`). Until
then customers see their address but can't change it.

## Moving to several websites

Before the first customer gets a second website, run once:
`npx tsx --env-file=.env src/scripts/migrateWebsiteSlots.ts --apply` (in
`backend/`; without `--apply` it only counts). It gives older records
`slot: 0` and drops the old one-per-user-and-product indexes, which would
otherwise refuse a second website. The live Website product must use
`${SITE}` too: paste the compose file and name from this folder.
