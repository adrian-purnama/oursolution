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
2. The image is `ghcr.io/adrian-purnama/instatic:1.0.0-fedier.10`, built from
   fork commit `88da8ea7`, and pinned by digest in `product.json`. A new fork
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
public address, `https://web-<site>.<DEPLOY_DOMAIN>`, right after it is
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
the name, subdomain and data folders all use it; a website product may not
use `${USERNAME}` at all. `${SECRET}` is per website; the first keeps the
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

Before the first customer gets a second website, run once:
`npx tsx --env-file=.env src/scripts/migrateWebsiteSlots.ts --apply` (in
`backend/`; without `--apply` it only counts). It gives older records
`slot: 0` and drops the old one-per-user-and-product indexes, which would
otherwise refuse a second website. The live Website product must use
`${SITE}` too: paste the compose file, name and subdomain from this folder.
