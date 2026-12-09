# Content contract

What the storefront reads from the CMS (`apps/cms`, Payload). Decision: [ADR 0017](../../adr/0017-storefront-pages-from-payload-blocks.md).

- [`page.v1.json`](page.v1.json): a page and its blocks, as one document from `GET /api/pages` at `depth=1`. JSON Schema 2020-12.
- [`catalog.md`](catalog.md): products, categories and collections synced from Medusa, and how the storefront reads them ([ADR 0019](../../adr/0019-catalog-sync-from-medusa-to-payload.md)). Schema: [`catalog.v1.json`](catalog.v1.json).
- The schema describes what the CMS returns and is checked in tests. The storefront never rejects a page at runtime because of it. Unknown blocks render nothing. An unknown value in a presentational enum (`background`, `appearance`, `width`, `style`, `imagePosition`) falls back to the first listed value. An unknown `mimeType` drops that image, as if it were missing. Any other unknown value drops the block.

## Theme

```text
GET {CMS_URL}/api/globals/theme?depth=1
```

- Public read; only CMS staff (`admin`, `editor`) update it, never an API-key role ([ADR 0019](../../adr/0019-catalog-sync-from-medusa-to-payload.md)). It holds nothing private.
- Fields:
  - `preset`: `default`, `ocean` or `forest`.
  - `brandColour`: `#rgb` or `#rrggbb`, or null. The CMS stores it normalised.
  - `mode`: `light`, `dark` or `system`.
  - `logo`: `{ light, dark }`, the full logo. Each is a `media` document (the same shape as a page image at `depth=1`) or null.
  - `icon`: `{ light, dark }`, a square logo icon, in the same shape.
  - `logo` and `icon` were added in v1 without a version change: an older storefront ignores them.
- The storefront checks every value again (`parseTheme` in `@waylo-commerce/ui`). An unknown preset or mode, or an invalid colour, falls back to the default for that field.
- Logo and icon images go through the same checks as page images (`CMS_MEDIA_URL` origin, `mimeType`, size). One that fails them, or a deleted one, counts as empty.
- `light` is drawn on light backgrounds and `dark` on dark ones. When one is empty the other is used for both. With the theme's `mode` set to `system`, the storefront follows the visitor's device.
- Where they show: the logo in the header, checkout header and footer, in place of the store name. The icon is the browser tab icon, chosen by the browser's own colour scheme, and replaces the brand square next to the store name when there's no logo. With neither, the storefront shows the brand square and store name.
- The storefront uses the store name as the logo's alt text, not the media `alt`, because the logo is the home link's only content.
- Cached for 10 seconds per server, with a 1.5-second timeout. Any error renders the default theme.
- `preset` and `mode` are Postgres enums, so a new value needs a Payload migration. A new value is additive: an older storefront falls back to the default.

## Sign-in panel

```text
GET {CMS_URL}/api/globals/sign-in-panel?depth=1
Authorization: users API-Key {CMS_STOREFRONT_API_KEY}
```

- The image panel beside the sign-in and register forms on `/<countryCode>/account`, shown from the `small` breakpoint up.
- Read by the storefront server with the `storefront` API key, never anonymously. Staff (`admin`, `editor`) read and update it; no API-key role updates it.
- Fields:
  - `image`: a `media` document (the same shape as a page image at `depth=1`) or null.
  - `quote`: text, at most 200 characters, without quotation marks, or null.
  - `quoteName`: the quote's author, at most 60 characters, or null.
  - `quoteRole`: the author's role and company, at most 80 characters, or null.
  - `benefits`: up to 3 `{ id, text }`, each `text` at most 40 characters.
- The storefront checks every value again. The image goes through the same checks as page images; one that fails them, or a deleted one, counts as empty.
- Empty `image` uses the storefront's built-in photo. Empty `quote` hides the quote and its author; empty `quoteName` hides only the author. Empty `benefits` hides the list. Text is trimmed and cut to the limits above.
- Until the global is first saved (no `updatedAt`), and whenever the key is unset or the CMS doesn't answer, the storefront shows its built-in panel.
- Cached for 60 seconds per server, with a 1.5-second timeout.

## Reading a page

```text
GET {CMS_URL}/api/pages?where[slug][equals]=<slug>&depth=1&limit=1
```

- Before any fetch, the storefront checks the slug against the slug pattern below, at most 96 characters. A failing slug returns 404 without calling the CMS. The query string is built with `URLSearchParams`.
- The response is Payload's list envelope (`docs`, `totalDocs`, ...). The page is `docs[0]`, and an empty `docs` means no published page has that slug.
- Anonymous reads return published pages only, and so do the `sync` and `storefront` API keys. Media is public. Every other collection needs a role that `apps/cms/src/payload/access.ts` allows; being signed in is not enough, because API keys are signed in too ([ADR 0019](../../adr/0019-catalog-sync-from-medusa-to-payload.md)).
- `depth=1` populates `media` fields. Catalog picks (`collection`, `category`, `products`, `categories`) never populate: they stay CMS ids, and the storefront reads the handle fields instead. Every other reference in a block is a handle or a path string, so no deeper depth is needed.
- Drafts:
  - Add `draft=true` and send `Authorization: users API-Key <CMS_PREVIEW_API_KEY>`.
  - The key belongs to a dedicated CMS user that can only read.
  - It is used only on the storefront server, in preview, and never sent from the browser.
- Caching:
  - The storefront caches published reads per slug for 10 seconds per server, in a bounded LRU: a found page and a confirmed miss.
  - It gives up after 1.5 seconds.
  - Errors, timeouts and draft reads are never cached.
  - Fallbacks are in ADR 0017.

## Routing

- **Slugs:**
  - The slug `home` is the storefront's home, `/<countryCode>`, and `/<countryCode>/home` redirects there. Any other slug is `/<countryCode>/<slug>`.
  - Slugs are lowercase words joined by single hyphens.
  - The CMS refuses reserved slugs: `account`, `api`, `cart`, `categories`, `checkout`, `collections`, `order`, `preview`, `products`, `store`.
- **The reserved list:** the storefront owns it. A PR that adds a top-level storefront route adds its slug here, in `page.v1.json` and in the CMS validation. If a page already uses that slug, the same PR renames it with a migration.
- **Link `href` values:**
  - `/path`: a storefront path without the country code, which the storefront adds. This applies to block links and rich-text links alike. `//` and `/\` are refused, because browsers read both as another host.
  - `#anchor`: an anchor on the same page.
  - `https://`, `mailto:` and `tel:` are used as they are. Anything else, `http://` included, is refused by the CMS and rendered as plain text.

## Blocks

- `layout` is an ordered array. Each item has `id`, `blockType`, an optional `blockName` (an editor label, never rendered), `anchorId` and `background`.
- `background` is a theme token, not a colour: `default`, `muted`, `dark`, `brand`.
- **`anchorId`:**
  - Becomes the section's `id` for `#` links. When it is null, the section has no `id`.
  - The CMS checks it is unique within a page.
- **Commerce references are handles:**
  - Editors pick synced records instead of typing handles: records that aren't archived, and only published products. The CMS fills each handle field from its pick's current handle when the page is saved and again on every read, so a handle renamed in Waylo Commerce follows without re-saving the page.
  - A picked product that is no longer published gives no handle. A page whose pick has since been archived, or whose product is no longer published, can't be published until the editor removes it. Removing every pick clears the handles it filled, so an emptied category grid means every top-level category again.
  - A handle typed before pickers existed is kept, read-only, until the editor picks a record. A write that leaves out a block's earlier pick clears its handles, even if it sends typed ones: picks win.
  - `productHandles` can be empty on a read when every picked product has stopped being published (page.v1 allows it since the pickers), and the rail renders nothing.
  - The storefront resolves them per request, in the visitor's region and with their company pricing.
  - A handle that no longer exists is skipped, and a rail or grid with nothing left renders nothing. Only a `categoryHandles` list saved empty means every top-level category.
  - A `categoryGrid` card's thumbnail is the category's featured image from the admin (Medusa `metadata.featured_image`, an absolute http(s) URL), else the CMS category's `image`, else the category's initial.
  - In `productRail`, the pick (or a kept typed handle) that matches `source` is required, and `limit` caps every source, including hand-picked products. A new `source` value adds its own `if` in the schema.
  - `productRail.badge` is an optional label (24 characters at most) shown on every card in that rail.
- **Deleted media:** Payload lets an editor delete an image a page still uses, and the page then returns `null` for it. The mapping layer drops a missing optional image. A block whose required image is missing (`mediaText`) renders nothing. A `heroSlider` slide whose image is missing is dropped, and a slider with no slides left renders nothing.
- **Heroes:** `hero` is a single banner and `heroSlider` holds one to six slides. The first hero of either kind on a page carries the page's `h1` (a slider's first slide). `heroSlider` was added in v1 without a version change: an older storefront treats it as an unknown block. A slide's optional `mobileImage` (added later, also additive) replaces `image` on phones.
- **Quick order:** `quickOrder` resolves `productHandle` through the buyer's own product listing (prices, stock, visibility). `variantIds` only orders and limits the first view; buyers can filter and search the rest. Added in v1 without a version change, like `heroSlider`.
- **Focal points:** `media.focalX`/`focalY` are set by the editor on the image. Wherever the storefront crops an image to fit (`object-fit: cover`), it centres the crop on that point.
- **FAQ:** `faq.intro` and `faq.contactLink` are optional and additive: text and a button beside the questions. The first question renders open.
- **Sign up:** `signUp` is the trade account section: photo with an optional customer quote, heading, up to six benefits, one apply link and an optional sign-in prompt and link. It has no form fields yet, because no backend receives trade applications. Added in v1 without a version change.
- A `blockType` the storefront doesn't know renders nothing in production and a placeholder in development.

## Rich text

Lexical JSON (`{ root }`). The CMS editor in blocks has exactly these features:

- paragraph
- headings h2 to h4
- bullet and numbered lists (no checklist)
- quote
- bold, italic, underline, strikethrough and inline code
- links to URLs only (internal document links switched off)

The storefront renders these node types:

- `paragraph`, `heading` (`tag` `h2` to `h4`), `list` (`listType` `bullet` or `number`) with `listitem`, `quote`, `linebreak`
- `link` and `autolink`: `fields.url` uses the same allowlist as `href`, and `fields.newTab` opens a new tab with `rel="noopener noreferrer"`
- `text`, with `format` bits: bold 1, italic 2, strikethrough 4, underline 8, code 16

Children of any other node type render without the wrapper.

### Renderer rules

The storefront renderer is the only XSS control, because a CMS user can write Lexical JSON over REST without the editor's settings.

- **Tags:** `heading` maps through a fixed switch (`h2`, `h3`, `h4`, else `p`). Never pass `node.tag` or `node.type` to `createElement`.
- **Alignment:** `format` on block nodes maps to a fixed set of alignments, never into `style` or `className` unchecked.
- **Links:**
  - Every `href` and `fields.url` is checked again in the storefront, against the same pattern as the schema. A failing link renders as plain text.
  - `/path` always becomes `/${countryCode}${href}`.
- **Anchors:** `anchorId` is checked against its pattern before it becomes an `id`.
- **Structured data:** JSON-LD (for example FAQ) goes through TanStack Start's `head().scripts`, written as `JSON.stringify(data).replace(/</g, "\\u003c")`, so an editor's text can't close the `<script>`. It is the only raw script content built from CMS data. The storefront's one other inline script is a constant that applies the visitor's dark-mode setting before hydration.
- **Limits:** `limit` (at most 12) and handle arrays (at most 12 products, 24 categories) are clamped before the storefront calls Medusa.

## Media

- **Public from upload:** every upload is public from the moment it is saved, including images for unpublished pages. File names are random.
- **Fields:** `media` items have `url` (absolute `https://` on the CMS's `S3_FILE_URL` host, which the storefront knows as `CMS_MEDIA_URL`; in development, the CMS's `PAYLOAD_SERVER_URL`, with `http://localhost` accepted only outside production), `alt` (required), `width`, `height`, `mimeType` (`image/jpeg`, `image/png`, `image/webp` or `image/avif`, never SVG) and `sizes`.
- **Sizes:** `thumbnail` (400 wide), `card` (800 wide) and `hero` (1920 wide).
- **Missing sizes:** a size whose `url` is null wasn't generated because the original is smaller. Use the original.

## Preview

Live preview of a draft page in the CMS admin ([ADR 0017](../../adr/0017-storefront-pages-from-payload-blocks.md), "Preview rules"). Preview is off unless every setting below is valid.

- **Settings:**
  - CMS: `CMS_PREVIEW_SECRET` (at least 32 characters) and `STOREFRONT_URL` (the storefront's origin).
  - Storefront: `CMS_PREVIEW_SECRET` (the same value), `CMS_PREVIEW_API_KEY` (at least 32 characters, the API key of the read-only `preview` CMS user) and `CMS_PUBLIC_ORIGIN` (the CMS origin the editor's browser uses).
  - In production `STOREFRONT_URL` and `CMS_PUBLIC_ORIGIN` must be bare `https://` origins, and with a preview key set `CMS_URL` must be `https://`.
- **Signed values.** A token and a cookie value have the same shape, `<body>.<signature>`:
  - `body` is base64url (no padding) of the UTF-8 string `<id>|<slug>|<exp>`: the page's integer id, its slug (the slug rules above) and an expiry in Unix seconds.
  - `signature` is base64url (no padding) of HMAC-SHA256 with `CMS_PREVIEW_SECRET` as the key over `<purpose>.<body>`, where `purpose` is `token` or `cookie`, so one can't be used as the other.
  - The storefront compares signatures in constant time and refuses an expired value, an `exp` further out than its purpose allows, an id that isn't a positive integer, or a slug that fails the slug pattern.
  - Test vector, secret `0123456789abcdef0123456789abcdef`, id `12`, slug `about-us`, exp `1900000000`, purpose `token`: `MTJ8YWJvdXQtdXN8MTkwMDAwMDAwMA.xBTUSBqbnIL2NxJsWuCSIaTTLtu5SpLHjxNxPPExybw`.
- **Token:** minted by the CMS's `livePreview.url` on page load and on save, valid for 10 minutes. The preview URL is `{STOREFRONT_URL}/preview?token=<token>`. A page without an id or a valid slug gets no preview URL.
- **`GET /preview?token=<token>`** (storefront):
  - Valid token: sets the cookie and redirects (303) to `/<NEXT_PUBLIC_DEFAULT_REGION>` for `home`, otherwise `/<NEXT_PUBLIC_DEFAULT_REGION>/<slug>`.
  - Invalid or expired token: 401 with a page telling the editor to save or reload. Preview off: 404.
  - A browser request that is neither the live-preview iframe (`Sec-Fetch-Dest: iframe`) nor a page whose `Referer` is on `CMS_PUBLIC_ORIGIN`: 403, and no cookie. A token link sent to a buyer can't plant a draft cookie on them.
- **Cookie:** `__Host-waylo-preview-<id>=<cookie value>; Path=/; Max-Age=14400; HttpOnly; Secure; SameSite=None; Partitioned`. The value's `exp` is 4 hours out and its id must equal the id in the name. One cookie per page, so previewing a second page doesn't end the first.
- **Draft read:** when a page request has a valid cookie for that slug, the storefront reads `GET {CMS_URL}/api/pages/<id>?draft=true&depth=1` with the preview key, never through the published cache, and renders it with `useLivePreview` (`serverURL` is `CMS_PUBLIC_ORIGIN`, `depth` 1).
- **`POST /preview/data`** (storefront), called by `useLivePreview`'s `requestHandler`:
  - Request: `Content-Type: application/json`, at most 1 MiB, body `{ "endpoint": "pages/<id>", "data": { ... } }` where `data` is the form data the admin posted to the iframe.
  - Refused: preview off (404), a cross-site request, meaning neither `Sec-Fetch-Site: same-origin` nor an `Origin` equal to `NEXT_PUBLIC_BASE_URL` (403), another content type (415), a larger body (413), any other endpoint or a `data` that isn't an object (400), and no valid cookie for that id (401). The cookie check of any page comes before the body is read. No CORS headers.
  - Before forwarding, the storefront removes references that would make the CMS populate another document with the preview key: `doc` keys below the top level (Lexical internal links) and any object whose `relationTo` isn't `media`. The contract has neither.
  - Sends `POST {CMS_URL}/api/pages/<id>` with `Authorization: users API-Key <CMS_PREVIEW_API_KEY>`, `Content-Type: application/json`, `X-Payload-HTTP-Method-Override: GET` and the body `{ "data": <data>, "depth": 1, "draft": true }`. Nothing else from the request is forwarded.
  - Answers with the CMS's populated document mapped to the storefront's page props (`apps/web/src/lib/cms/types.ts`) and the cookie's id, as `application/json` with `X-Content-Type-Options: nosniff`, or 502 when the CMS fails or the result doesn't map. Products and categories for a handle added since the page loaded show after a save or reload.
- **`GET /preview/exit?id=<id>`:** clears that page's cookie, or every preview cookie without `id`, and redirects to the storefront home.
- **Headers on every preview response** (the routes above and a page rendered from a draft): `Content-Security-Policy: frame-ancestors <CMS_PUBLIC_ORIGIN>`, `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`, and no `X-Frame-Options`.
- **Browser:** the only CMS value sent to the browser is `CMS_PUBLIC_ORIGIN`. The browser never calls the CMS API, and pages are mapped on the storefront server, so `CMS_MEDIA_URL` stays there too.
- **Scope:** a cookie opens one page's draft. That holds only while no `pages` field populates other pages (ADR 0017); adding one needs a review of the data route.

## Changes

- **Additive in v1:** a new block type, a new optional field, or a new enum value. The storefront ignores what it doesn't know, or drops the block, as described at the top of this file.
- **Breaking (needs `page.v2.json` and a Payload migration):** removing or renaming a block or field, making a field required, or changing a type. The CMS and storefront deploy together per tenant, so v2 replaces v1 in one release that changes both.
- **Enforcement:** a PR that changes the CMS's page shape updates this folder in the same PR. `apps/cms` checks it:
  - `pnpm --filter @waylo-commerce/cms test:unit`: the schema compiles and its examples pass, the CMS's slug, anchor and link rules and its enums use this schema's values, and Payload's generated schema (the source of `payload-types.ts`) has the same blocks, fields, enums and required fields.
  - `pnpm --filter @waylo-commerce/cms test:integration:http` (needs Postgres): sample pages created through Payload, with every block, pass the schema as `GET /api/pages` returns them.
