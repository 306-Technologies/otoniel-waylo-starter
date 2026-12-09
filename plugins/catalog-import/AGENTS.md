# plugins/catalog-import (`@waylo-commerce/import`): product import from other platforms

Imports a platform's product export, or any CSV mapped to our fields ([ADR 0022](../../docs/adr/0022-import-from-other-platforms.md)). Admin routes: `docs/specs/openapi/import/`. Custom CSV contract: `docs/specs/import/README.md`.

The feature is called "import" everywhere (package, `import` module, tables, routes, UI). Only this folder and `src/modules/catalog-import/` keep the old name, because they hold committed migrations, which can't move.

## How it runs
- Upload (`create-import`): validate the currency, sales channel and stock location, then `build-import-preview` parses the file, maps columns to fields and plans each product against the catalog. `save-import-preview` writes the import, its file and its rows in one transaction.
- `update-import-mapping` previews the stored file again and replaces the rows (their ids change). Its replace step has no compensation: it is the last step and one transaction.
- `delete-import` soft-deletes the import and its rows, then erases the file for good (`purge-import-file`, last step, no compensation). The hourly job deletes imports left in `mapping` or `previewed` for 7 days.
- `src/import` is pure: `csv.ts` reads the file, `mapping.ts` resolves field to column, `formats/*` convert rows into `SourceProduct`, `convert-file.ts` checks them, `plan.ts` decides create, update, skip or error.

- Running: `confirm-import` flips the import to `running` in one guarded statement (a partial unique index allows one running import). The every-minute job (`run-imports`) advances it under a lock: `runImport` re-reads the status before each product, runs `import-catalog-product` and records the outcome. A product that throws is `failed` with its reason and its writes are undone; the rest go on. A worker that takes the lock marks the import alive, so it resumes after any restart; 30 minutes without progress while another worker holds the lock marks it `failed`. A worker that loses its lock (Redis) stops after the product it is on.
- `import-catalog-product`: categories, tags, images, then create (one step) or update (plan, product fields, existing variants, new variants, sales channel: each its own step with compensation), then prices (add new, then remove replaced) and stock. Variants match by SKU, or by option values when they have none.
- Prices: only the chosen currency's base price (no price list, no rules, no quantity tier) is changed, through the pricing module. Never pass `prices` to the product or variant update workflows: they replace the whole price list.
- Images: `fetch-image.ts` only connects to checked public addresses (pinned lookup), follows at most 3 redirects, caps 10 MB and 20 s, and keeps only JPEG, PNG, WebP, GIF and AVIF by their first bytes. Files are stored public through the File module; the product keeps our URL and `metadata.import_images` maps source to stored URL so a re-import doesn't copy again. `IMPORT_ALLOW_PRIVATE_IMAGES` opens private addresses outside production only.
- A re-import can't add a new option value to an existing product (options are shared in Medusa 2.22); the product fails with a reason.

- Run-state changes (start, end, record, mapping replace) are guarded single transactions; `knexOf` uses the transaction context. Never call `getKnex()` alone: it runs outside the transaction.

## Rules
- A format declares every column it reads as a field (`formats/*.ts`). Converters read `values.<field key>`, never a header name, so a mapping can point any field at any column.
- Parsing runs in the request, so every input is bounded: 20 MB, 500 columns, 100,000 rows, 64 KB descriptions, 1,000 variants, and no regex that backtracks on cell text. Keep new parsing linear.
- Converters are pure and throw `ValueError` for one product's bad value; the product becomes an `error` row and the rest go on. Refuse what we can't represent; don't approximate it.
- The uploaded file lives in `import_file`, never the file module: Medusa's local file provider serves "private" files publicly. Never select it, or a row's `data`, on a read path (`api/projections/import.ts`).
- Real merchant exports never go in the repo. Fixtures are synthetic, in the platform's column layout.
- Prices are major units. `price_range` is JSON so decimals stay exact.

## Platform quirks (from real exports)
- WooCommerce: weights like `.5`; a variation can leave an attribute empty meaning "any value" (only varying attributes become options); the weight unit is in the column name.
- Magento: category paths separated by `,`, root category first; images are paths under `media/catalog/product`; store-view rows are translations.
- Wix: two exports (`handle` + PRODUCT/VARIANT/MEDIA, older `handleId` + surcharges); media are file ids on `static.wixstatic.com`; swatches `#hex:name` or `rgb(…):name`; older stores repeat one SKU on every variant.
- OpenCart: columns carry the language (`name(en-gb)`, `Name (bg)`); categories may be ids; a whole workbook saved as CSV continues with other sheets after the products.
- BigCommerce: checked against the official template only; a real multi-variant export still needs testing *(verify)*.

## Gotchas
- `medusa plugin:build` needs `src/admin` to exist.
- `db:generate` needs `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` (local: `localhost`, `5442`, `postgres`, `postgres`).
- The upload is multipart (`bodyParser: false` plus `uploadCatalogFile`), so every body value arrives as a string; `mapping` is JSON in a string.
