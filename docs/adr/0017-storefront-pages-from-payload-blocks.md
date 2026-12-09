# 0017: Storefront pages from Payload blocks

Status: accepted; access helpers and draft-read rule superseded by [0019](0019-catalog-sync-from-medusa-to-payload.md)
Date: 2026-11-11
Supersedes: the content-reading and REST-access parts of [0014](0014-payload-runs-inside-the-storefront.md) and [0015](0015-payload-runs-as-its-own-app.md)

## Context

- Merchants need a home page and landing pages they can change without a developer. Waylo Commerce is open source, so most adopters won't have one on hand.
- 0014 said the storefront reads content through Payload's local API and that REST is for signed-in CMS users only. 0015 moved Payload into its own Next.js app and left the reading method open.
- The CMS has a `pages` collection with drafts and one rich-text field. No storefront page reads it.
- `@payloadcms/richtext-lexical` (3.91.0), which holds the React renderer, has `@payloadcms/next` and `payload` as peers. `@payloadcms/live-preview-react` needs only React.
- Earlier block builders taught three lessons:
  - Block components that take raw CMS data can't be reused.
  - A library with a schema for every marketing section costs more than it saves.
  - Every block needs an anchor and a single renderer registry.

## Decision

- **Reading.** The storefront reads content over Payload's REST API. It never imports `payload` or the CMS config.
- **Access.** This changes 0014 and 0015.
  - Anonymous REST reads of `pages` return published documents only. `media` is publicly readable, because images are on public pages.
  - The `theme` global (preset, brand colour, mode) is publicly readable too. Its shape is in the content contract.
  - Every other collection and global stays signed-in only, including `users`.
  - Drafts are read only on the server, and only in preview, with the API key of a dedicated `preview` CMS user that can only read.
  - Payload's default lets any signed-in user do anything, so the access model below is required. Without it the preview key would be an admin credential.
- **Access model** (built in the CMS PR, before any key exists):
  - **`users`:**
    - `auth.useAPIKey: true`, and a `role` field (`admin`, `editor`, `preview`).
    - `role` defaults to `editor`. The first user is forced to `admin` in the first-user hook, and the CMS PR's migration sets every existing user to `admin`.
    - Payload loads `req.user` from the database on every request, for JWTs and API keys alike, so a role change applies on the next request. Access checks read `req.user.role`, never the decoded token.
    - Only admins create, update or delete users. Only admins change `role`, `enableAPIKey` or `apiKey`. Non-admins read only themselves. Payload (3.91) never returns `apiKey` on reads; the admin sees it once, when generating it.
    - `admin` access (the admin panel) refuses `preview`. The first-user hook stays.
    - The preview user gets a random password that is never stored, and an admin creates its key.
  - **`pages`:**
    - `read` is `true` for signed-in users and `{ _status: { equals: "published" } }` for everyone else.
    - `readVersions` needs a signed-in user and is never public.
    - `create`, `update` and `delete` refuse anonymous and `preview`. `trash` stays off.
  - **`media`:**
    - `read` is public. `create`, `update` and `delete` refuse anonymous and `preview`.
    - Uploads get a random file name in a hook, so URLs don't reveal the original name. Public `read` still lets anyone list the library (`GET /api/media`); it is needed so pages can populate their images.
  - **Everything else:** every other collection, including Payload's internal ones, uses a shared `notPreview` helper by default: `({ req }) => Boolean(req.user) && req.user.role !== "preview"`, so anonymous callers are refused too. `payload-preferences` keeps Payload's owner-only access. No `cors` or `csrf` entry is added for the storefront: it reads from its server, and live preview fetches through the storefront server too (see Preview), so CORS stays closed.
- **Fetching and caching.**
  - The storefront checks a slug against the contract's pattern (96 characters at most) before any fetch, and returns 404 without calling the CMS when it fails.
  - Query strings are built with `URLSearchParams`.
  - Published pages are cached per slug and per server for 10 seconds, in a bounded LRU (500 entries): a page found and a confirmed miss. Errors and timeouts (1.5 seconds) aren't cached.
  - Draft reads take a separate code path that can't write to that cache.
  - `CMS_URL` and the preview variables are read only in server-only modules, never with a `VITE_` or `NEXT_PUBLIC_` prefix. `CMS_URL` is never returned from a loader; preview sends `CMS_PUBLIC_ORIGIN` instead. With a preview key set, production refuses a `CMS_URL` that isn't `https://`.
- **Pages.**
  - One `pages` collection holds title, slug, a `layout` blocks field and an SEO group. `layout` replaces the existing `content` rich-text field, which the CMS PR drops in its migration. That discards any existing `content` data (nothing reads it today).
  - The page with slug `home` is the storefront's home, `/<countryCode>`. `/<countryCode>/home` redirects there.
  - The CMS refuses slugs the storefront routes or reserves (the list is in the contract).
  - There is no separate home global.
- **Contract.**
  - The content shape is specified first in [`docs/specs/content/`](../specs/content/README.md).
  - Payload's config must match it, and a test in the CMS checks the schema Payload generates from the config against the contract. The committed `payload-types.ts` is regenerated from that same config.
  - The CMS and the storefront deploy together per tenant, so a breaking change (v2) ships in one release that changes both.
- **Blocks.**
  - One Payload `Block` per file.
  - A shared helper adds the fields every block has:
    - `anchorId`, optional, at most 64 characters and unique per page, checked by a CMS validate hook
    - `background`, a theme token (`default`, `muted`, `dark`, `brand`)
  - Blocks have no colour pickers, so they follow the theme and dark mode.
  - The first set is hero, product rail, category grid, rich text, media and text, CTA band, feature grid and FAQ.
  - A new block is added when a second page needs it. Until then the section is built in code.
- **Commerce data.**
  - Blocks reference Medusa products, categories and collections by handle.
  - They never store prices, stock or names. Prices depend on region and company, so the storefront fetches products when it renders.
  - In v1 handles are text fields. A search picker in the CMS can follow.
- **Rendering.**
  - A storefront mapping layer turns CMS data into plain props, and block components never see Payload shapes.
  - One registry maps `blockType` to a component. An unknown block type renders nothing in production and a placeholder in development.
  - The contract schema checks CMS output in tests. The storefront never rejects a page at runtime because of it.
- **Rich text.**
  - The storefront renders Lexical JSON with its own small renderer, which supports the node set in the contract.
  - CMS editors used in blocks are configured to that set: headings h2 to h4, bullet and numbered lists, quote, and links to URLs only (no internal document links).
  - Links outside the contract's scheme allowlist render as plain text.
  - Storefront code never uses `dangerouslySetInnerHTML`, and the CMS generates no HTML. The only raw script content is JSON-LD, written through TanStack Start's `head().scripts` with the escape from the contract.
  - A CMS user can write Lexical JSON over REST that skips the editor's settings, so the storefront renderer is the XSS control. Its rules are in the contract.
  - The CMS also validates the same link allowlist on link fields and on the rich-text link feature.
- **Media.**
  - A `media` upload collection with required alt text and fixed image sizes.
  - It accepts `image/jpeg`, `image/png`, `image/webp` and `image/avif` only. No SVG: an SVG can carry script, and the bucket serves files publicly.
  - Files are stored in S3-compatible object storage through `@payloadcms/storage-s3` and served from the bucket's public URL: the adapter's `generateFileURL` builds every URL from `S3_FILE_URL`, and `disablePayloadAccessControl` keeps the CMS out of the download path.
  - The bucket allows public `GetObject` only, never listing.
  - It is served from a host that is neither the CMS nor the storefront origin.
  - Its credentials can only put, get and delete objects in that one bucket.
  - The storefront renders media only from the `CMS_MEDIA_URL` origin, which is the CMS's `S3_FILE_URL`. Any image optimizer allowlists that host alone.
  - In development, missing storage settings mean local disk. Payload then serves files from `PAYLOAD_SERVER_URL`, so `CMS_MEDIA_URL` is that URL. `http://localhost` media is accepted only when `NODE_ENV` isn't `production`. In production the CMS refuses to start without the storage settings, like `PAYLOAD_SECRET`.
- **Fallback.**
  - If the CMS has no `home` page or doesn't answer, the home route renders the home page built in code.
  - Other slugs return 404 when the CMS answers without a page. When the CMS doesn't answer, they show an error page, not a 404.
- **Preview** comes in a later PR:
  - a draft-mode route in the storefront that checks a token and sets a cookie
  - Payload `admin.livePreview` pointed at it
  - `useLivePreview` on the page, with a `requestHandler` that goes through the storefront server.
- **How live preview works** (checked in the Payload 3.91 source and the `live-preview` packages):
  - `admin.livePreview.url` runs only on the CMS server: in the document view (a server component) when the page loads, and again in `buildFormState` on save and autosave, not while the editor types. The function is stripped from the browser config; only the URL it returns reaches the admin, as the iframe's `src`.
  - On each change, the admin posts a `payload-live-preview` message with the unsaved form data into the iframe. The hook accepts a message only when `event.origin === serverURL`, an exact match, so `serverURL` is the bare public CMS origin, with no path or trailing slash. A mismatch fails silently.
  - For every accepted message, the default handler sends the form data from the browser to `${serverURL}/api/<collection>/<id>` as a `POST` with `X-Payload-HTTP-Method-Override: GET` and `credentials: 'include'`, so Payload can populate relations. That needs CORS and CSRF entries for the storefront origin, and relies on the admin's CMS cookie, which a cross-site iframe may not send.
  - `requestHandler` replaces that fetch and must return a `Response`. The messages still go directly between the admin and the iframe.
- **Preview rules** for that PR:
  - **Route:**
    - Takes a short-lived token, not the raw secret, because the URL lands in the live-preview iframe and access logs. The `livePreview.url` function mints it on the CMS server as HMAC-SHA256 over `id|slug|exp` with `CMS_PREVIEW_SECRET`, expiring within minutes, and the storefront checks it.
    - The URL and token are new on page load and on save. Re-opening preview without a save reuses the last URL, whose token may have expired; the route then shows a page that tells the editor to save or reload.
    - Checks the token in constant time, and accepts only a slug that passes validation as its redirect target.
  - **Cookie:**
    - One cookie per page, named `__Host-waylo-preview-<id>` (`Path=/`, no `Domain`), holding a signed value with that page's id and slug, checked on the server. The draft loader and the data route accept only that page, so a leaked token or cookie opens one draft, not every draft, and previewing a second page doesn't end the first.
    - `HttpOnly; Secure; SameSite=None; Partitioned` (live preview is a cross-site iframe; `Partitioned` keeps it to the CMS admin as top-level site where browsers support it _(verify Safari)_).
    - Its max-age covers an editing session without saves, at most a few hours. When it expires, the data route returns 401 and the page tells the editor to save or reload.
    - An exit route clears it.
  - **Data route:** `requestHandler` posts to a storefront server route, never to the CMS. The route:
    - refuses requests without a valid preview cookie, for any page other than the cookie's
    - refuses cross-site requests: it requires `Content-Type: application/json` and `Sec-Fetch-Site: same-origin` (or an `Origin` equal to the storefront origin), and sends no CORS headers
    - accepts only `pages/<id>`, with an id of the CMS's id type, and never builds a CMS URL from any other part of the request
    - caps the body size and builds the CMS request itself: body `{ data, depth: 1, draft: true }`, headers `Content-Type: application/json` and `X-Payload-HTTP-Method-Override: GET`, nothing forwarded from the client. Payload merges the body over the query and puts `locale` into the URL unencoded, so `select`, `populate`, `joins`, `locale` and the rest are never passed through.
    - calls the CMS from the server with `CMS_PREVIEW_API_KEY`
    - returns `application/json` with `X-Content-Type-Options: nosniff`
  - The CMS answers with the posted data, populated, not the stored document, and doesn't 404 a missing id when data is posted. So the id check isn't an access boundary: the preview role's read access (pages and media) is. The one-page scope holds only while no `pages` field (relationship, join, or a Lexical relationship or upload) populates other pages; adding one needs a review of the data route. The storefront treats the result like any CMS output, through the mapping layer and renderer rules.
  - **Framing:** preview responses, including the draft-mode route's redirect target and preview error pages, send `Content-Security-Policy: frame-ancestors` set to `CMS_PUBLIC_ORIGIN`, so the admin can embed them and nothing else can. If the storefront has a global CSP, preview responses send that policy with only `frame-ancestors` replaced, as one header, and send no `X-Frame-Options`.
  - **Browser config:** the only CMS value preview responses send to the browser is `CMS_PUBLIC_ORIGIN`, for `serverURL`. It is never `CMS_URL`, which may be a private address. `useLivePreview` uses the same `depth` (`1`) as the first page load, or populated images drop out after the first edit.
  - **Responses:** every preview response sends `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`, so no CDN or proxy can cache a draft.
  - **Missing settings:** preview is off when `CMS_PREVIEW_SECRET` or `CMS_PREVIEW_API_KEY` is unset or shorter than 32 characters, or when `CMS_PUBLIC_ORIGIN` is unset or not a valid origin.
- **Environment.**
  - The CMS gets `S3_BUCKET`, `S3_FILE_URL`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`, the same names `apps/api` uses. It gets `CMS_PREVIEW_SECRET` when preview ships.
  - The storefront gets `CMS_URL` and `CMS_MEDIA_URL`, plus `CMS_PREVIEW_API_KEY`, `CMS_PREVIEW_SECRET` and `CMS_PUBLIC_ORIGIN` when preview ships. `CMS_PUBLIC_ORIGIN` is the browser-facing CMS origin, and production refuses one that isn't a bare `https://` origin.
  - Each one goes in its app's `.env.template` in the PR that first reads it.

Rejected:

- Payload's local API in the storefront: it brings `payload`, the database driver and the CMS config, which imports `next`, into the TanStack app.
- Payload's Lexical React renderer: it drags in `@payloadcms/next`.
- Rendering HTML converted in the CMS: it needs `dangerouslySetInnerHTML`.
- Free colour fields on blocks: they break theming, dark mode and contrast.
- Storing product data in blocks: it goes stale and ignores B2B pricing.
- A home global next to `pages`: two places with the same fields, SEO and preview.
- Keeping REST closed and reading published pages with an API key: a credential on every storefront server for content that is public anyway.

## Consequences

- Published pages and every uploaded image can be read by anyone who knows the CMS host.
  - Media is public from the moment of upload, including images for unpublished pages, and anyone can list the whole library.
  - The `media` collection's admin description tells editors so.
  - Nothing private may go in a page or the media library. Drafts stay behind the access model.
- The storefront owns a Lexical renderer and its tests. A new rich-text feature in the CMS editor is a contract change.
- Payload's Postgres adapter creates tables per block, so a rename is a migration. Block `slug`s and `dbName`s never change once shipped.
- A new top-level storefront route adds its slug to the reserved list in the same PR. If a CMS page already uses that slug, the PR includes the migration that renames it.
- Every tenant needs a bucket and its credentials.
- A CMS outage costs content pages, not the home page or the store.
- Safari and browsers with third-party cookies off may block the preview cookie inside the cross-site iframe, so preview can fail there unless the CMS and storefront share a registrable domain _(verify)_.
- Payload has no click-to-edit overlays like Sanity's stega _(verify)_, so preview is side-by-side live preview.
- We know it works when all of these hold:
  - a published page renders at its slug
  - for a published page with a newer unpublished draft, an anonymous caller gets the published content or nothing, never the draft, from all of these:
    - `/api/pages?draft=true&where[slug][equals]=<slug>`
    - `/api/pages/:id?draft=true`
    - `/api/pages?where[_status][equals]=draft`
    - `/api/pages/count?draft=true`
  - anonymous `/api/pages/versions` and `/api/pages/versions/:id` are refused
  - anonymous `/api/users` and `/api/users/first-register` are refused, and `forgot-password` doesn't reveal whether an email exists
  - the preview key is refused on `POST /api/users`, `GET /api/users` (other users), `PATCH /api/pages/:id` and `/admin`
  - an SVG upload is refused
  - a draft doesn't render without preview
  - in preview, an edit in the admin shows in the iframe without a save, and the browser makes no request to the CMS API
  - the preview data route refuses a request without the preview cookie, for another page, for any endpoint other than `pages/<id>`, without `Content-Type: application/json`, or from another site
  - a `select`, `populate` or `locale` sent to the data route doesn't reach the CMS
  - the home page falls back when the CMS is stopped
  - a product rail shows company prices for a signed-in buyer
- The CMS checks above (drafts and versions for anonymous callers, `/api/users` and `first-register`, `forgot-password`, the preview key, SVG uploads) run in `apps/cms`'s integration test (`pnpm --filter @waylo-commerce/cms test:integration:http`), against a database built from the committed migrations.
