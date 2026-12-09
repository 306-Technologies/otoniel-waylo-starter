// Blocks changes that should never be committed, whichever tool or agent made them.
// Runs in the lefthook pre-commit hook (staged files) and in CI (diff against the base branch).
//
//   node scripts/guard-files.mjs --staged
//   node scripts/guard-files.mjs --base origin/main
import { execFileSync } from "node:child_process";
import { isBuildOutput, isEnvFile, isForeignLockfile, isMigration } from "./guard-rules.mjs";

const args = process.argv.slice(2);
const baseIndex = args.indexOf("--base");
const diffArgs =
  baseIndex >= 0
    ? ["diff", "--name-status", "--no-renames", `${args[baseIndex + 1]}...HEAD`]
    : ["diff", "--cached", "--name-status", "--no-renames"];

const output = execFileSync("git", diffArgs, { encoding: "utf8" });
const changes = output
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [status, path] = line.split("\t");
    return { status, path };
  });

const problems = [];

for (const { status, path } of changes) {
  if (isEnvFile(path) && status !== "D") {
    problems.push(`${path}: env files hold secrets. Commit .env.template instead.`);
  }

  if (isMigration(path) && (status === "M" || status === "D")) {
    problems.push(`${path}: committed migrations must never change. Add a new migration instead.`);
  }

  if (isBuildOutput(path)) {
    problems.push(`${path}: build output. Edit the source and rebuild.`);
  }

  if (isForeignLockfile(path) && status !== "D") {
    problems.push(`${path}: this repo uses pnpm only. Remove the extra lockfile.`);
  }
}

if (problems.length) {
  console.error("Guardrail check failed:\n" + problems.map((p) => `  - ${p}`).join("\n"));
  process.exit(1);
}
