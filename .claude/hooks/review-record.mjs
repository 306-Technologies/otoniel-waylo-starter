// SubagentStop hook (matcher: reviewer|security-auditor): records the agent's
// verdict for the current commit so review-gate.mjs can let a push or PR through.
// Never blocks: always exits 0 so the agent can finish.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { REVIEW_AGENTS, recordFile } from "./review-config.mjs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const agent = String(input.agent_type ?? "");
const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const verdictOf = (text) =>
  String(text ?? "")
    .trimStart()
    .split("\n")[0]
    .match(/^Verdict:\s*(PASS WITH FIXES|PASS|BLOCKED)\s*$/i);

// Only a delivered handback after the latest prompt counts (resumed agents).
const isPrompt = (message) =>
  message?.role === "user" &&
  (typeof message.content === "string" ||
    (message.content ?? []).some((block) => block?.type === "text"));

const lastHandback = (path) => {
  const sent = new Map();
  let attempted = false;
  let report = "";
  if (!path) return { attempted, report };
  for (const line of readFileSync(path, "utf8").split("\n")) {
    let message;
    try {
      message = JSON.parse(line).message;
    } catch {
      continue;
    }
    if (isPrompt(message)) {
      sent.clear();
      attempted = false;
      report = "";
    }
    if (!Array.isArray(message?.content)) continue;
    for (const block of message.content) {
      if (message.role === "assistant" && block?.type === "tool_use" && block.name === "SubagentHandback") {
        attempted = true;
        sent.set(block.id, String(block.input?.message ?? ""));
      }
      if (message.role === "user" && block?.type === "tool_result" && sent.has(block.tool_use_id)) {
        if (!block.is_error) report = sent.get(block.tool_use_id);
        sent.delete(block.tool_use_id);
      }
    }
  }
  return { attempted, report };
};

// An unreadable review overwrites any earlier record, so an old pass can't stand.
const record = (verdict) => {
  const branch = git("branch", "--show-current");
  if (!branch) return;
  const file = recordFile(root, branch, agent);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    JSON.stringify(
      {
        agent,
        branch,
        sha: git("rev-parse", "HEAD"),
        verdict,
        dirty: git("status", "--porcelain") !== "",
        at: new Date().toISOString(),
      },
      null,
      2,
    ),
  );
};

try {
  if (!REVIEW_AGENTS.includes(agent)) process.exit(0);
  const handback = lastHandback(input.agent_transcript_path);
  const match = verdictOf(handback.attempted ? handback.report : input.last_assistant_message);
  if (!match) {
    console.error(`review-record: no 'Verdict:' first line in ${agent}'s delivered report; recorded UNKNOWN.`);
  }
  record(match ? match[1].toUpperCase() : "UNKNOWN");
} catch (error) {
  console.error(`review-record: ${error.message}; recording UNKNOWN.`);
  try {
    record("UNKNOWN");
  } catch {}
}
process.exit(0);
