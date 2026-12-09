// PreToolUse hook (Edit|Write|MultiEdit): stops Claude before it edits a file the
// pre-commit hook and CI would reject anyway. Rules come from scripts/guard-rules.mjs.
// Exit code 2 blocks the tool call and shows stderr to Claude.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { isBuildOutput, isEnvFile, isForeignLockfile, isMigration } from "../../scripts/guard-rules.mjs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const target = input.tool_input?.file_path;
if (!target) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = relative(root, resolve(root, target)).split("\\").join("/");

const block = (reason) => {
  console.error(`Blocked edit to ${rel}: ${reason}`);
  process.exit(2);
};

if (isEnvFile(rel)) {
  block("env files hold secrets. Edit .env.template and ask the user to update their local file.");
}
if (isBuildOutput(rel)) {
  block("build output. Edit the source and rebuild.");
}
if (rel === "pnpm-lock.yaml" || isForeignLockfile(rel)) {
  block("lockfile. Change package.json and run `pnpm install`. This repo uses pnpm only.");
}

// Committed migrations may have run in staging or production. Add a new one instead.
if (isMigration(rel) && existsSync(resolve(root, rel))) {
  let tracked = false;
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", rel], { cwd: root, stdio: "ignore" });
    tracked = true;
  } catch {
    tracked = false;
  }
  if (tracked) {
    block("this migration is already committed. Add a new migration with `db:generate` (see the plugin-migration skill).");
  }
}

process.exit(0);
