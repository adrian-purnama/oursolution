# Template demos

Uploading a template's ZIP (Admin, Websites, Templates) also makes its demo.
Nobody fills in a demo address:

1. The backend opens the ZIP in a private Instatic, the "demo maker".
2. It reads every page, picture, style and script a visitor can reach.
3. It stores them in MongoDB (`templateDemos`) and serves them at
   `/demo/<name>/` on the API. The app shows them at `/demo/<name>`.

The demo maker holds one site at a time and only works during an upload, so
one is enough for every template. Visitors never reach it, and demos stay up
when it is off. Demos are always hidden from Google, whatever the ZIP says.

An export of a branch holds only drafts, since Instatic publishes nothing but
its main branch. The demo maker then publishes its pages and list entries
first, and Fedier keeps that finished ZIP instead of the uploaded one. An
export with anything published is kept as it is. Without the demo maker a
branch's ZIP stays a draft, with a warning.

Fedier also drops pictures and fonts that nothing in the ZIP mentions, since
an export holds the whole media library. This needs no demo maker.

## Development

    docker compose -f deploy/template-renderer/docker-compose.yml up -d

In `backend/.env`: `TEMPLATE_RENDERER_URL=http://localhost:3901` and a
`TEMPLATE_RENDERER_PASSWORD` you make up (12+ characters).

## Production

The service is in the main `docker-compose.yml`, on a network only the
backend shares. Set `TEMPLATE_RENDERER_PASSWORD` in the service's
Environment tab; without it, templates have no demo and the rest works.

Changing the password: restart the demo maker, which forgets the old one.

## What a demo cannot do

It is a copy of the published pages. Forms do not send, and lists that load
more from the server do not load. A script that builds a root path itself
(`'/menu'`) leaves the demo: read the address from a link on the page.
