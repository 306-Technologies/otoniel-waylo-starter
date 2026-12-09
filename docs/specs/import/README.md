# Waylo Commerce product template (v1)

The `waylo` (custom CSV) import format ([ADR 0022](../../adr/0022-import-from-other-platforms.md)): a CSV for OpenCart and any platform without a supported export. `GET /admin/imports/template` serves it with two example products.

## File
- CSV, comma-separated, UTF-8 (a BOM is fine), first row is the header. Column order doesn't matter; unknown columns are ignored.
- The column names below are the defaults. A file with other names imports when its columns are mapped to these fields in the import (`GET /admin/imports/formats` lists the field keys). `Images`, `Categories` and `Tags` can each be mapped to several columns, for example `Image 1`, `Image 2`.
- One row per variant. Rows of one product share `Handle`. Product columns are read from the product's first row and may be left empty on the others.
- Up to 20 MB and 10,000 products.
- Lists inside a cell are separated by `|`. A category path uses ` > ` between levels.

## Columns
| Column | Required | Level | Value |
|---|---|---|---|
| `Handle` | | product | Groups variant rows; matches an existing product without SKUs. Turned into a handle: `Model ABC` becomes `model-abc`. Without a Handle column, each row is its own product, its handle made from its title. Rows group by the value as written; two products whose handles come out the same can't be imported. |
| `Title` | yes | product | |
| `Description` | | product | Plain text. HTML is converted to text. |
| `Status` | | product | `published` or `draft`. Empty is `published`. Only used when the product is created. |
| `SKU` | | variant | Unique. Matches existing products on re-import. |
| `Barcode` | | variant | |
| `Price` | yes | variant | Major units in the currency chosen in the import, dot as decimal separator: `19.99`. |
| `Stock` | | variant | Whole number. Sets the quantity at the chosen stock location and turns on inventory tracking. |
| `Weight (g)` | | variant | Grams. |
| `Option 1 Name` … `Option 3 Name` | | product | For example `Size`. |
| `Option 1 Value` … `Option 3 Value` | with its name | variant | For example `M`. Each variant's combination must be unique. |
| `Images` | | product | `https` image URLs, `\|`-separated, first is the thumbnail. JPEG, PNG, WebP, GIF or AVIF, up to 10 MB each. |
| `Categories` | | product | Category paths, `\|`-separated: `Bags\|Accessories > Bags`. Missing categories are created. |
| `Tags` | | product | `\|`-separated. |

## Versioning
Changes are additive: a new optional column keeps v1 files valid. A required or removed column is a new version, served at its own template path.
