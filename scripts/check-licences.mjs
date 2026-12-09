// Enforces the licence policy in docs/plugin-shortlist.md and ADR 0011, and keeps docs/dependency-licences.md current.
// Reads each package's own `license` field: `pnpm licenses` reports Medusa's "SEE LICENSE IN LICENSE" as MIT.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ALLOWED = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
]);
const ENTERPRISE_PACKAGES = ["@medusajs/rbac", "@medusajs/auth-oidc"];
const ENTERPRISE_SOURCE = [
  /@medusajs\/(medusa\/)?(rbac|auth-oidc)\b/,
  /MEDUSA_FF_RBAC/,
  /Modules\.RBAC\b/,
];
const ENTERPRISE_CONFIG = [...ENTERPRISE_SOURCE, /(\brbac|["']rbac["'])\s*:/];
const LIST_PATH = "docs/dependency-licences.md";

const exceptions = JSON.parse(
  readFileSync(new URL("./licence-exceptions.json", import.meta.url), "utf8"),
);

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const git = (args) => execFileSync("git", args, { encoding: "utf8" });

const declaredLicence = (manifest) => {
  const { license, licenses } = manifest;
  if (typeof license === "string") return license;
  if (license && typeof license.type === "string") return license.type;
  if (Array.isArray(licenses)) {
    const types = licenses.map((entry) =>
      typeof entry === "string" ? entry : entry?.type,
    );
    if (types.every((type) => typeof type === "string"))
      return `(${types.join(" OR ")})`;
  }
  return "Unknown";
};

// Evaluates an SPDX expression against ALLOWED. Anything it can't parse, including WITH, is not allowed.
const isAllowed = (expression) => {
  const tokens = expression.match(/\(|\)|[^\s()]+/g) ?? [];
  let position = 0;
  const parseOr = () => {
    let result = parseAnd();
    while (tokens[position] === "OR") {
      position += 1;
      result = parseAnd() || result;
    }
    return result;
  };
  const parseAnd = () => {
    let result = parseAtom();
    while (tokens[position] === "AND") {
      position += 1;
      result = parseAtom() && result;
    }
    return result;
  };
  const parseAtom = () => {
    const token = tokens[position++];
    if (token === "(") {
      const result = parseOr();
      if (tokens[position++] !== ")") throw new Error("unbalanced");
      return result;
    }
    if (token === undefined || ["OR", "AND", "WITH", ")"].includes(token))
      throw new Error("unexpected token");
    return ALLOWED.has(token);
  };
  try {
    const result = parseOr();
    return position === tokens.length && result;
  } catch {
    return false;
  }
};

const matchesName = (pattern, name) =>
  pattern.endsWith("*")
    ? name.startsWith(pattern.slice(0, -1))
    : pattern === name;

const findException = (name, licence) =>
  exceptions.find(
    (entry) => matchesName(entry.package, name) && entry.licence === licence,
  );

const problems = [];

for (const file of git(["ls-files", "package.json", "*/package.json"])
  .split("\n")
  .filter(Boolean)) {
  const manifest = readJson(file);
  for (const field of [
    "dependencies",
    "devDependencies",
    "peerDependencies",
    "optionalDependencies",
  ]) {
    for (const name of Object.keys(manifest[field] ?? {})) {
      if (ENTERPRISE_PACKAGES.includes(name)) {
        problems.push(
          `${file}: ${name} is Medusa Enterprise Edition and must not be a direct dependency (ADR 0011).`,
        );
      }
    }
  }
}

const sources = git([
  "ls-files",
  "*medusa-config.ts",
  "*.env.template",
  "apps/api/src/*.ts",
  "plugins/*/src/*.ts",
  "plugins/*/src/*.tsx",
  "packages/*/src/*.ts",
])
  .split("\n")
  .filter(Boolean);
for (const file of sources) {
  const source = readFileSync(file, "utf8");
  const patterns = file.endsWith("medusa-config.ts")
    ? ENTERPRISE_CONFIG
    : ENTERPRISE_SOURCE;
  for (const pattern of patterns.filter((entry) => entry.test(source))) {
    problems.push(
      `${file}: matches ${pattern}, a Medusa Enterprise Edition feature (ADR 0011).`,
    );
  }
}

const report = JSON.parse(
  execFileSync("pnpm", ["licenses", "list", "--prod", "--json"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  }),
);

const packages = new Map();
for (const entries of Object.values(report)) {
  for (const entry of entries) {
    const paths = entry.paths ?? [entry.path];
    for (const path of paths) {
      const manifestPath = join(path, "package.json");
      if (!existsSync(manifestPath)) {
        problems.push(
          `${entry.name}: no package.json at ${path}, so its licence can't be checked.`,
        );
        continue;
      }
      const manifest = readJson(manifestPath);
      const licence = declaredLicence(manifest);
      const platformSpecific = Boolean(manifest.os || manifest.cpu);
      packages.set(`${entry.name}@${licence}`, {
        name: entry.name,
        licence,
        platformSpecific,
      });
    }
  }
}

const usedExceptions = new Set();
const byLicence = new Map();
const addToList = (licence, name) => {
  if (!byLicence.has(licence)) byLicence.set(licence, new Set());
  byLicence.get(licence).add(name);
};

for (const { name, licence, platformSpecific } of packages.values()) {
  const allowed = isAllowed(licence);
  const exception = allowed ? undefined : findException(name, licence);
  if (exception) usedExceptions.add(exception);
  if (!allowed && !exception) {
    problems.push(`${name}: ${licence}`);
    continue;
  }
  // Platform binaries differ by OS, so the list shows the exception pattern rather than each binary.
  if (!platformSpecific) addToList(licence, name);
  else if (exception) addToList(licence, exception.package);
}

const sections = [...byLicence.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([licence, names]) => {
    const label = isAllowed(licence)
      ? ""
      : " (exception, see `scripts/licence-exceptions.json`)";
    const rows = [...names].sort().map((name) => `- \`${name}\``);
    return [`## ${licence}${label}`, "", ...rows].join("\n");
  });

const list = [
  "# Dependency licences",
  "",
  "Generated by `pnpm licences:write`. Do not edit by hand.",
  "",
  "Every package in the production dependency tree of the workspace, grouped by the licence in its own `package.json`. Platform-specific binaries differ by OS, so they appear only through their exception pattern. The policy is in [`plugin-shortlist.md`](plugin-shortlist.md#licence-policy).",
  "",
  ...sections.flatMap((section) => [section, ""]),
].join("\n");

if (process.argv.includes("--write")) {
  writeFileSync(LIST_PATH, list);
  console.log(`wrote ${LIST_PATH}`);
} else if (!existsSync(LIST_PATH) || readFileSync(LIST_PATH, "utf8") !== list) {
  problems.push(`${LIST_PATH} is out of date. Run \`pnpm licences:write\`.`);
}

for (const entry of exceptions.filter((entry) => !usedExceptions.has(entry))) {
  console.warn(
    `Unused exception: ${entry.package} (${entry.licence}). Remove it if no platform needs it.`,
  );
}

if (problems.length) {
  console.error(
    "Licence check failed. Remove the dependency, or record a reviewed exception in scripts/licence-exceptions.json:\n" +
      problems.map((problem) => `  - ${problem}`).join("\n"),
  );
  process.exit(1);
}

console.log(`Licence check passed: ${packages.size} packages.`);
