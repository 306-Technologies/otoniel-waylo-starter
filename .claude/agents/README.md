# Agents

Claude Code subagents. Each `.md` file with a `name` in its frontmatter is an agent; this README has none, so it isn't loaded as one. The checklists they run live in `docs/conventions/` so people and other coding agents use the same standard (ADR 0001).

| Agent | Model | Edits code | Runs | Purpose |
|---|---|---|---|---|
| `reviewer` | opus | No | When branch work is done, and before Claude pushes or opens a PR from a non-main branch (enforced by `.claude/hooks/review-gate.mjs`) | Runs `docs/conventions/review.md`, lint, types, and tests; prints a verdict and a PR handoff summary |
| `security-auditor` | opus | No | When a branch touches sensitive paths (`SENSITIVE_PATHS` in `.claude/hooks/review-config.mjs`), gated like the reviewer; full-repo audit on request | Runs `docs/conventions/security.md` |
| `integration-researcher` | sonnet | No | Before integration work, or on request | Which endpoints, fields, and payloads a provider integration needs. Never calls the provider API |

## Conventions
- One file per agent, named after its role. Flat folder until there are about 8.
- Model pinned per role: opus for judgment, sonnet for building and research, haiku for mechanical work.
- Least privilege: read-only agents list `tools` and put `Edit`, `Write`, `Agent` in `disallowedTools`. No agent gets permissions beyond `.claude/settings.json`.
- No `memory`. Lessons go into `AGENTS.md`, `docs/conventions/`, and skills through reviewed PRs.
- Every agent ends with a handoff summary for the PR.
- The description says when to use it. "Use proactively" means the main session delegates without being asked.
- `integration-researcher` only gets the MCP servers named in its `tools`. When a provider docs MCP is added to `.mcp.json`, add `mcp__<server>__*` there too. Never give it a server that can write or send.

## The review gate
- When `reviewer` or `security-auditor` finishes, `.claude/hooks/review-record.mjs` stores its verdict for the current commit in `.claude/.review/` (git-ignored).
- `.claude/hooks/review-gate.mjs` blocks Claude's `git push` and `gh pr create` from a non-main branch with changes vs `main` unless that commit has a `PASS` or `PASS WITH FIXES` from `reviewer`, plus `security-auditor` when a changed file matches `SENSITIVE_PATHS`. New commits need new reviews.
- It only gates Claude. CI and branch protection are the real gate.
