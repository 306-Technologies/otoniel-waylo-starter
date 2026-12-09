# Waylo Commerce

Open-source, B2B-native commerce platform built on Medusa.

## Layout

- `apps/api` (`@waylo-commerce/api`): Medusa backend and admin
- `apps/web` (`@waylo-commerce/web`): TanStack Start storefront
- `apps/cms` (`@waylo-commerce/cms`): Payload CMS, admin at `/admin`
- `plugins/*`: Waylo Commerce Medusa plugins, published as `@waylo-commerce/<name>`
- `packages/eslint-config`, `packages/typescript-config`: shared config
- `docs`: architecture notes, specs, runbooks

## Requirements

- Node 22.22+
- pnpm 8.15.9 (`corepack enable`)
- Docker for local Postgres, Redis, Garage and Typesense, or your own URLs for each

## Getting started

```sh
npm create waylo-commerce@latest my-store
```

(or `pnpm create waylo-commerce my-store`). Use `.` for an empty current folder, or leave the name out and press Enter for `waylo-commerce`. It downloads Waylo Commerce into `my-store` and runs `pnpm waylo:setup` there; you only need Node 22.22+ and git. While the repository is private you need access to it on GitHub (`gh auth login` or an SSH key). In a clone you already have, run `pnpm waylo:setup` instead.

Setup asks for your admin email and password, then:
- **With Docker running**, it offers to run Postgres, Redis, file storage (Garage, S3-compatible) and search (Typesense) in containers and fills in every setting itself.
- **Without Docker**, or if you'd rather use your own, it asks for each one: a Postgres URL, a Redis URL (or none), an S3-compatible endpoint such as Garage with its bucket and keys (or keep uploads on disk), and a Typesense URL (or search with Postgres). Press Enter on any of them to run just that one in Docker.

It installs dependencies, writes `apps/api/.env` and `apps/web/.env.local` (backing up any existing ones), builds the plugins, migrates, creates the admin user and the storefront's publishable key, and offers to start the API (:9000, admin at /app) and storefront (:8000). If either port is taken it uses the next free one (9001, 9002… and 8002, 8003…; 8001 is left for the CMS), writes it to `PORT` and `WEB_PORT`, and prints the real links. Running it again is safe: signing secrets and Garage keys are kept.

Scripted: `npm create waylo-commerce@latest my-store -- --docker --email admin@example.com --password <password> --no-start` (or the same flags on `pnpm waylo:setup`).

### By hand

```sh
pnpm install
pnpm db:up                                  # Postgres on 5442, Redis on 6389
cp apps/api/.env.template apps/api/.env
cp apps/web/.env.template apps/web/.env.local
pnpm db:migrate                             # runs migrations and the initial data seed
pnpm --filter @waylo-commerce/api exec medusa user -e admin@example.com -p <password>
pnpm dev:api                                # API on :9000, admin at :9000/app
```

Then put the publishable key in `apps/web/.env.local` as `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (`pnpm --filter @waylo-commerce/api exec medusa exec ./src/scripts/print-publishable-key.ts` prints it), and run:

```sh
pnpm dev:web                                # storefront on :8000
```

For the CMS, `cp apps/cms/.env.template apps/cms/.env.local`, set `PAYLOAD_SECRET` (`openssl rand -hex 32`), and run `pnpm dev:cms` (admin on :8001/admin). To create the first CMS user, set `PAYLOAD_ALLOW_FIRST_USER=true`, sign up at `/admin`, then remove it. In development Payload creates its tables itself; releases run `pnpm cms:migrate`.

## Common commands

```sh
pnpm dev            # everything
pnpm build
pnpm lint
pnpm check-types
pnpm test
pnpm seed           # optional demo products
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Everyone follows the [Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). For help, see [SUPPORT.md](SUPPORT.md). How the project is run: [GOVERNANCE.md](GOVERNANCE.md).
