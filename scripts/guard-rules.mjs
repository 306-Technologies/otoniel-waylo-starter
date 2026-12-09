// Path rules shared by scripts/guard-files.mjs (git hooks and CI) and
// .claude/hooks/guard-edits.mjs (Claude Code, at edit time). One copy of each rule.

export const isEnvFile = (path) =>
  /(^|\/)\.env(\.[^/]+)?$/.test(path) && !path.endsWith(".env.template");

// Payload's migrations/index.ts is the registry it rewrites for every new migration, not a migration.
export const isMigration = (path) =>
  /(^|\/)migrations\/[^/]+\.ts$/.test(path) && !/(^|\/)payload\/migrations\/index\.ts$/.test(path);

export const isBuildOutput = (path) => /(^|\/)(\.medusa|\.next|dist)\//.test(path);

export const isForeignLockfile = (path) =>
  /(^|\/)(package-lock\.json|yarn\.lock|bun\.lockb?)$/.test(path);
