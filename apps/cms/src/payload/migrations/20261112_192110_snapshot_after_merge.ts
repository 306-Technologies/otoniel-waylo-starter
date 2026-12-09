import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres"

// No schema change. #65 (theme logos) and #66 (catalog roles) each generated a migration from the
// same snapshot, so 190208's snapshot lacks the logo columns that 182120 adds. This migration only
// carries a snapshot of the full schema, so the next migrate:create diffs against the real state.
export async function up(_args: MigrateUpArgs): Promise<void> {}

export async function down(_args: MigrateDownArgs): Promise<void> {}
