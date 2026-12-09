// Shared by review-gate.mjs and review-record.mjs.

// Agents whose verdict is recorded per commit.
export const REVIEW_AGENTS = ["reviewer", "security-auditor"];

// A branch touching any of these also needs a passing security-auditor review.
export const SENSITIVE_PATHS = [
  /(^|\/)src\/api\/webhooks\//,
  /(^|\/)src\/api\/middlewares(\.ts|\/)/,
  /(^|\/)src\/api\/store\//,
  /(^|\/)src\/providers\//,
  /(payment|checkout|refund|capture|payout|credit|stripe|auth|permission|approval|role)/i,
  /(^|\/)\.env\.template$/,
  /(^|\/)medusa-config\.ts$/,
  /^\.claude\/(settings\.json|hooks\/)/,
  /^scripts\/guard-/,
  /^lefthook\.yml$/,
  /^\.github\/workflows\//,
  /(^|\/)\.npmrc$/,
];

export const recordFile = (root, branch, agent) =>
  `${root}/.claude/.review/${branch.replaceAll("/", "__")}.${agent}.json`;
