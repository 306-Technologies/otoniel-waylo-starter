# Contributing

Thanks for helping build Waylo Commerce. This file covers how to get a change merged. The rules every change follows live in [`AGENTS.md`](AGENTS.md) and [`docs/`](docs/README.md). They apply to people and coding agents alike.

## Before you start

- Bugs and small fixes: open a PR, or an issue first if you aren't sure it's a bug.
- Features, new plugins, new routes or events, and anything that changes a contract: open an issue first so we can agree on the approach. Hard-to-reverse decisions get an ADR in `docs/adr/`.
- Security issues: never in a public issue. See [`SECURITY.md`](SECURITY.md).

## Set up

Follow the [README](README.md#getting-started). You need Node 22.22+, pnpm (`corepack enable`), and Docker.

## Make a change

1. Branch off `main`. One change per branch, around 400 changed lines at most.
2. Read the nearest `AGENTS.md` and the relevant files in `docs/conventions/`. Repeatable tasks (new plugin, migration, API route, subscriber or job, admin feature, integration) have step-by-step guides in `.agents/skills/`.
3. Contract first: specify a new or changed API route in `docs/specs/openapi/` and a new or changed event in `docs/specs/events/` before you build it. Changes are additive. A breaking change needs a new version.
4. Add tests for new behaviour ([`docs/conventions/testing.md`](docs/conventions/testing.md)).
5. If you changed anything under `plugins/` or `packages/`, add a changeset: `pnpm changeset`.
6. If you added or upgraded a dependency, run `pnpm licences:write` and commit the updated `docs/dependency-licences.md`. A dependency outside the [licence policy](docs/plugin-shortlist.md#licence-policy) needs a maintainer-approved exception.
7. Run the checks, narrow first:

   ```sh
   pnpm --filter <package> lint
   pnpm --filter <package> check-types
   pnpm --filter <package> test:unit   # where the package has unit tests
   pnpm lint && pnpm check-types && pnpm build && pnpm test
   ```

## Open a pull request

- Fill in the PR template. Link the issue it closes.
- Self-review against [`docs/conventions/review.md`](docs/conventions/review.md), and also against [`docs/conventions/security.md`](docs/conventions/security.md) if your change touches a path it lists.
- CI must pass and a maintainer must approve. `main` is protected: no direct or force pushes.
- Pre-commit hooks (lefthook) block env files, edited migrations, build output, and foreign lockfiles, and scan for secrets if gitleaks is installed. CI runs the same checks, always scans for secrets, and checks dependency licences. Don't bypass the hooks with `--no-verify`.

## Commits

- Short, lower-case subject with a conventional prefix where it fits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.
- No secrets, internal URLs, or client or merchant details in code, comments, commits, or docs. This repo is public.

## Licence of contributions

The project licence and the contributor sign-off (DCO or CLA) are still being decided. This section will say what you agree to when you contribute once they are.
