import type { SqlEntityManager } from "@medusajs/framework/mikro-orm/knex"
import type { Context } from "@medusajs/framework/types"
import {
  generateEntityId,
  InjectManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils"
import {
  McpAuditEntry,
  McpAuthorizationCode,
  McpClient,
  McpConfirmation,
  McpGrant,
  McpRateCounter,
  McpToken,
} from "./models"
import type {
  ConsumedCode,
  ConsumedConfirmation,
  ConsumedRefreshToken,
} from "./types"

function knexOf(sharedContext: Context<SqlEntityManager>) {
  const manager = sharedContext.transactionManager ?? sharedContext.manager
  const knex = manager?.getTransactionContext() ?? manager?.getKnex()
  if (!knex) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No database connection for the MCP auth module")
  }
  return knex
}

// Codes, refresh tokens and confirm tokens are single-use: each is spent with
// one conditional update, so two requests racing with the same value can't
// both succeed.
class McpAuthModuleService extends MedusaService({
  McpAuditEntry,
  McpAuthorizationCode,
  McpClient,
  McpConfirmation,
  McpGrant,
  McpRateCounter,
  McpToken,
}) {
  @InjectManager()
  async consumeAuthorizationCode(
    codeHash: string,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {}
  ): Promise<ConsumedCode | undefined> {
    const knex = knexOf(sharedContext)
    const [row]: ConsumedCode[] = await knex("mcp_authorization_code")
      .where({ code_hash: codeHash })
      .whereNull("used_at")
      .whereNull("deleted_at")
      .where("expires_at", ">", knex.fn.now())
      .update({ used_at: knex.fn.now(), updated_at: knex.fn.now() })
      .returning(["id", "grant_id", "code_challenge", "redirect_uri"])
    return row
  }

  // The grant of a code that was already spent, so a replay can end it.
  @InjectManager()
  async findSpentAuthorizationCode(
    codeHash: string,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {}
  ): Promise<string | undefined> {
    const knex = knexOf(sharedContext)
    const [row]: { grant_id: string }[] = await knex("mcp_authorization_code")
      .select("grant_id")
      .where({ code_hash: codeHash })
      .whereNotNull("used_at")
      .whereNull("deleted_at")
    return row?.grant_id
  }

  @InjectManager()
  async consumeRefreshToken(
    tokenHash: string,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {}
  ): Promise<ConsumedRefreshToken> {
    const knex = knexOf(sharedContext)
    const [spent]: { id: string; grant_id: string }[] = await knex("mcp_token")
      .where({ token_hash: tokenHash, type: "refresh" })
      .whereNull("used_at")
      .whereNull("deleted_at")
      .where("expires_at", ">", knex.fn.now())
      .update({ used_at: knex.fn.now(), updated_at: knex.fn.now() })
      .returning(["id", "grant_id"])
    if (spent) {
      return { status: "valid", id: spent.id, grant_id: spent.grant_id }
    }

    const [used]: { grant_id: string }[] = await knex("mcp_token")
      .select("grant_id")
      .where({ token_hash: tokenHash, type: "refresh" })
      .whereNotNull("used_at")
      .whereNull("deleted_at")
    return used ? { status: "reused", grant_id: used.grant_id } : { status: "invalid" }
  }

  @InjectManager()
  async consumeConfirmation(
    tokenHash: string,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {}
  ): Promise<ConsumedConfirmation | undefined> {
    const knex = knexOf(sharedContext)
    const [row]: ConsumedConfirmation[] = await knex("mcp_confirmation")
      .where({ token_hash: tokenHash })
      .whereNull("used_at")
      .whereNull("deleted_at")
      .where("expires_at", ">", knex.fn.now())
      .update({ used_at: knex.fn.now(), updated_at: knex.fn.now() })
      .returning(["actor_type", "actor_id", "call_hash"])
    return row
  }

  // The calls counted in the actor's current window, this one included. A new
  // window starts the count again.
  @InjectManager()
  async countCall(
    key: string,
    windowStart: Date,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {}
  ): Promise<number> {
    const knex = knexOf(sharedContext)
    const result: { rows: { count: number }[] } = await knex.raw(
      `insert into mcp_rate_counter (id, key, window_start, count, created_at, updated_at)
       values (?, ?, ?, 1, now(), now())
       on conflict (key) where deleted_at is null do update set
         count = case when mcp_rate_counter.window_start = excluded.window_start
           then mcp_rate_counter.count + 1 else 1 end,
         window_start = excluded.window_start,
         updated_at = now()
       returning count`,
      [generateEntityId(undefined, "mcprate"), key, windowStart]
    )
    return Number(result.rows[0]?.count ?? 0)
  }
}

export default McpAuthModuleService