# Deploy

Ships a commit on `main` to production. The pipeline is in [deployment.md](../deployment.md); this is the operator's checklist.

## Before
1. The commit is on `main`, CI is green, and it has been on staging (`staging` branch) for at least one working day.
2. Read the migrations the release adds (`git diff <live sha>..<sha> -- '**/migrations/*.ts'`). Each must work with both the old and the new code ([database.md](database.md)). A dropped or changed module link needs `medusa db:migrate --execute-all-links`, run once by hand; plan it.
3. Note the live commit: the `deploy` tag's SHA in GHCR. That is the rollback target.

## Release
1. Fast-forward `deploy` to the commit: `git push origin <sha>:deploy`.
2. Approve the `production` environment in GitHub Actions when asked (twice: build, release).
3. The workflow redeploys the server first; it migrates with `RUN_MIGRATIONS=true` and must report healthy before the worker, storefront, CMS and docs move.
4. Hosts with several tenants: run `migrate-tenants <file>` from the new server image for the tenants whose server doesn't migrate on start ([database.md](database.md)).

## After
1. `/health` answers 200 on every tenant's API, and the storefront home renders.
2. For 15 minutes, watch the per-tenant 5xx ratio, p95 latency and error logs ([observability.md](../observability.md)). Compare with the hour before.
3. Place a test order on the staging tenant if checkout code changed.
4. Anything wrong that a fix-forward can't solve within 30 minutes: [rollback.md](rollback.md).
