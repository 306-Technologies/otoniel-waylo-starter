// Fails if pnpm-lock.yaml holds more than one @medusajs/types entry. Two copies
// make plugins compile against both, and `container.resolve(...)` returns
// `unknown`. .pnpmfile.cjs prevents this, but a lockfile regenerated with
// `--ignore-pnpmfile` (Renovate does this) brings the duplicate back.
import { readFileSync } from "node:fs";

const entries = readFileSync(
  new URL("../pnpm-lock.yaml", import.meta.url),
  "utf8",
)
  .split("\n")
  // Lockfile v6 keys look like `/@medusajs/types@x`, v9 like `'@medusajs/types@x'`.
  .filter((line) => /^ {2}'?\/?@medusajs\/types@/.test(line))
  .map((line) => line.trim().replace(/:$/, "").replace(/^'|'$/g, ""))
  // v9 lists each key under both `packages:` and `snapshots:`, so count distinct keys.
  .filter((entry, index, all) => all.indexOf(entry) === index);

if (entries.length === 0) {
  console.error(
    "No @medusajs/types entry found in pnpm-lock.yaml. Did the lockfile format change? Update this check.",
  );
  process.exit(1);
}

if (entries.length > 1) {
  console.error(
    `pnpm-lock.yaml has ${entries.length} copies of @medusajs/types:\n` +
      entries.map((entry) => `  - ${entry}`).join("\n") +
      "\nRun `pnpm install` locally (with .pnpmfile.cjs) and commit the lockfile.",
  );
  process.exit(1);
}
