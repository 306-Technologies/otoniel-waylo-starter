# Releasing

Two branches deploy, each to its own environment. Pushing to `main` or any other branch deploys nothing. Setup and the full picture are in [deployment.md](deployment.md).

| Push to | Deploys | GitHub environment | Image tag |
|---|---|---|---|
| `staging` | staging | `staging` | `staging` |
| `deploy` | production | `production` | `deploy` |

## Release in one command

```sh
git push origin <branch-or-commit>:staging   # staging first
git push origin <branch-or-commit>:deploy    # then production
```

## What happens next

1. **GitHub Actions starts** the `Deploy` workflow (`.github/workflows/deploy.yml`). Watch it under the repository's Actions tab.
2. **Images build** in parallel and are pushed to GHCR, tagged with the commit SHA:
   - `waylo-commerce-server` and `waylo-commerce-worker`
   - `waylo-commerce-storefront`, with the `NEXT_PUBLIC_*` values from the `production` environment baked in
   - `waylo-commerce-cms`
3. **Settings are checked**: the Coolify URL, token, and the app UUIDs. A missing one stops the release before anything changes.
4. **The server goes first.** Its `deploy` (or `staging`) tag moves to the new image and Coolify redeploys it. On start it runs the database migrations. The workflow waits until Coolify reports the deploy finished.
5. **Then the worker, storefront, CMS and docs.** Their tags move and Coolify redeploys them. The CMS runs the Payload migrations on start.
6. **Done** when the workflow run is green.

If any step fails, the run stops and the later steps don't run. What was already live keeps running.

## After a release

- Check the store, `/admin` on the CMS domain, and `/app` (Medusa admin) on the API domain.
- Coolify shows each app's logs under the `wayloAi` project.

## Roll back

Migrations only go forward, so roll back only to a commit with the same database schema. Point the `deploy` tags at that commit's images, then redeploy in Coolify:

```sh
docker buildx imagetools create --tag ghcr.io/<owner>/waylo-commerce-server:deploy ghcr.io/<owner>/waylo-commerce-server:<sha>
```

Do the same for `-worker`, `-storefront`, `-cms` and `-docs`.

## Changing a setting

- **Server, worker, or CMS secrets** (database, Redis, `PAYLOAD_SECRET`): change them in Coolify and restart that app. No rebuild needed.
- **Storefront public values** (`NEXT_PUBLIC_*`, including the publishable key): change them in that environment's GitHub settings (`production` or `staging`), then release again. They are baked in at build time.
