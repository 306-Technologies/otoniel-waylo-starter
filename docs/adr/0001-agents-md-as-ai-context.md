# 0001: AGENTS.md as the single source of AI context

Status: accepted
Date: 2026-10-19

## Context
Contributors use different coding agents (Claude Code, Codex, Cursor, Copilot). The repo will be public, and Waylo Commerce ships an agent kit to outside developers later.

## Decision
- `AGENTS.md` in the root and in scoped folders is the source of truth. Each folder's `CLAUDE.md` contains only `@AGENTS.md`.
- Conventions live in `docs/conventions/` and are linked, not copied into tool-specific rule files.
- Skills use the open `SKILL.md` format in `.agents/skills/`. `.claude/skills` is a symlink to it.
- Guardrails run as git hooks (lefthook) and in CI, so they apply whichever tool is used. `.claude/settings.json` is a convenience only.
- Private context lives in a separate private repo.
- The agent kit for outside developers is a separate deliverable and is not mixed with contributor context.

## Consequences
- One copy of every rule. No drift between tools.
- Tool-specific features (path-scoped rules, permission settings) are not relied on.
