import { Migration } from "@medusajs/framework/mikro-orm/migrations"

// "Catalog import" is now "import": rename the tables, the foreign key column and every constraint and index on them.
const renameAll = (from: string, to: string) => `
do $$
declare
  t text;
  r record;
begin
  foreach t in array array['${from}', '${from}_file', '${from}_product'] loop
    if to_regclass(format('%I', t)) is not null then
      execute format('alter table %I rename to %I', t, replace(t, '${from}', '${to}'));
    end if;
  end loop;
  foreach t in array array['${to}_file', '${to}_product'] loop
    if exists (select 1 from information_schema.columns where table_name = t and column_name = '${from}_id') then
      execute format('alter table %I rename column %I to %I', t, '${from}_id', '${to}_id');
    end if;
  end loop;
  for r in
    select c.conrelid::regclass::text as tbl, c.conname from pg_constraint c
    where c.conrelid in ('${to}'::regclass, '${to}_file'::regclass, '${to}_product'::regclass)
      and c.conname like '%${from}%'
  loop
    execute format('alter table %s rename constraint %I to %I', r.tbl, r.conname, replace(r.conname, '${from}', '${to}'));
  end loop;
  for r in
    select indexname from pg_indexes
    where tablename in ('${to}', '${to}_file', '${to}_product') and indexname like '%${from}%'
  loop
    execute format('alter index %I rename to %I', r.indexname, replace(r.indexname, '${from}', '${to}'));
  end loop;
end $$;`

export class Migration20261201170100 extends Migration {
  override async up(): Promise<void> {
    this.addSql(renameAll("catalog_import", "import"))
  }

  override async down(): Promise<void> {
    this.addSql(renameAll("import", "catalog_import"))
  }
}
