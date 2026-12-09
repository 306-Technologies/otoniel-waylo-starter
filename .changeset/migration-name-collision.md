---
"@waylo-commerce/automation": patch
"@waylo-commerce/data-sync": patch
---

Add uniquely named migrations so the automation pause and attempt-log schema and the data-sync `source_reference` table are always created. Both plugins shipped a `Migration20261202120000`, and Medusa tracks migrations by name only, so one of them was skipped.
