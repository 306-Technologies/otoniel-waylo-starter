# Secrets

## Where they live
- Production and staging secrets live in the managed secrets store, one folder per tenant, never in an env file, the repo, an image or a CI log. The hosting platform reads them at container start.
- GitHub Actions holds only deploy credentials, in the `production` and `staging` environments ([deployment.md](../deployment.md)).
- `.env.template` files list every variable; `.env` files are for local development only and are git-ignored.
- Who can read a tenant's folder: the platform's service identity and on-call engineers. Access is reviewed quarterly.

| Secret | Used by | Rotation |
|---|---|---|
| `JWT_SECRET`, `COOKIE_SECRET` | Server, worker | Yearly, or on suspected leak. Signs out every user |
| Database passwords (Medusa role, `payload` role) | Server, worker, CMS | Yearly |
| `PAYLOAD_SECRET` | CMS | Yearly. Signs out CMS users |
| `BUYER_TOKEN_SIGNING_KEY` | Server | Yearly, with overlap through the JWKS `kid` |
| `S3_SECRET_ACCESS_KEY` | Server, worker | Yearly |
| `AUTHORIZE_NET_*` keys | Server, worker | When the merchant regenerates them |
| `TYPESENSE_API_KEY` | Server, worker | Yearly |
| `WAYLO_AI_KEY` | Storefront | When Waylo issues a new one |
| `FORWARD_OTLP_AUTHORIZATION` | Collector | When Waylo issues a new one |
| Coolify and GHCR tokens | Deploy pipeline, hosts | Yearly |

## Rotating a secret
1. Generate the new value (`openssl rand -hex 32` for signing secrets) or get it from its provider. Don't paste it into chat or tickets.
2. Database password: `ALTER ROLE <role> PASSWORD '<new>'` from an admin session, then continue; the old connections keep working until restart.
3. Write the new value to the tenant's folder in the secrets store.
4. Restart the apps that use it (server first, then worker; storefront or CMS as listed). Check `/health` and sign in to the admin.
5. Revoke the old value at its provider where there is one (S3 key, API token).
6. Note the rotation date in the secrets store entry and, the first time, in the walkthrough log in [README.md](README.md).

`JWT_SECRET` and `COOKIE_SECRET` must stay at least 32 characters and differ from each other, or the server refuses to start.
