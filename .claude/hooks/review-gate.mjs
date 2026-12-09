// PreToolUse hook (Bash): blocks Claude's `git push` / `gh pr create` from a
// non-main branch until the current commit has a passing review from:
//   - reviewer, always
//   - security-auditor, when the branch touches SENSITIVE_PATHS
// Exit code 2 blocks the tool call and shows stderr to Claude.
// Only gates Claude. Developers can always push from their own terminal.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { SENSITIVE_PATHS, recordFile } from "./review-config.mjs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const command = String(input.tool_input?.command ?? "");
const gated = /(^|[\s;&|(])git\s+push\b|(^|[\s;&|(])gh\s+pr\s+create\b/.test(command);
if (!gated) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const git = (...args) => {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
};

const branch = git("branch", "--show-current");
if (!branch || branch === "main" || branch === "master") process.exit(0);

const base = git("rev-parse", "--verify", "origin/main") ? "origin/main" : "main";
const diff = git("diff", "--name-only", `${base}...HEAD`);
if (diff === null) {
  console.error(`Review gate on ${branch}: couldn't diff against ${base}; blocking. Fetch ${base} and retry.`);
  process.exit(2);
}
const changed = diff.split("\n").filter(Boolean);
if (changed.length === 0) process.exit(0); // nothing to review

const sha = git("rev-parse", "HEAD");
if (!sha) {
  console.error(`Review gate on ${branch}: couldn't read HEAD; blocking.`);
  process.exit(2);
}
const sensitive = changed.filter((f) => SENSITIVE_PATHS.some((re) => re.test(f)));
const required = ["reviewer", ...(sensitive.length ? ["security-auditor"] : [])];

const problems = [];
for (const agent of required) {
  const file = recordFile(root, branch, agent);
  let record = null;
  try {
    record = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  } catch {
    problems.push(`${agent}'s review record is unreadable; re-run it`);
    continue;
  }
  if (!record || record.sha !== sha) {
    problems.push(
      `${agent} hasn't reviewed commit ${sha.slice(0, 7)}` + (record ? ` (last review: ${String(record.sha).slice(0, 7)})` : ""),
    );
  } else if (record.verdict === "BLOCKED") {
    problems.push(`${agent} BLOCKED commit ${sha.slice(0, 7)}; fix its Blocker/Critical/High findings, commit, and re-run it`);
  } else if (record.verdict !== "PASS" && record.verdict !== "PASS WITH FIXES") {
    problems.push(`${agent}'s report on ${sha.slice(0, 7)} had no 'Verdict:' first line; re-run it`);
  }
}

if (problems.length) {
  const why = sensitive.length
    ? ` security-auditor is required because the branch touches: ${sensitive.slice(0, 5).join(", ")}${sensitive.length > 5 ? ", ..." : ""}.`
    : "";
  console.error(`Review gate on ${branch}: ${problems.join("; ")}. Run the missing agent(s) on this branch (they can run in parallel), then retry.${why}`);
  process.exit(2);
}
process.exit(0);
