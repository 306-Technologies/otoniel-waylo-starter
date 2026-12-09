// Applies .github/labels.json to the GitHub repo. Needs the gh CLI and repo admin rights.
//
//   node scripts/sync-labels.mjs           create or update every label in the file
//   node scripts/sync-labels.mjs --prune   also delete labels that aren't in the file
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const labels = JSON.parse(
  readFileSync(new URL("../.github/labels.json", import.meta.url), "utf8"),
);
const gh = (args) => execFileSync("gh", args, { encoding: "utf8" });

for (const { name, color, description } of labels) {
  gh([
    "label",
    "create",
    name,
    "--color",
    color,
    "--description",
    description,
    "--force",
  ]);
  console.log(`synced ${name}`);
}

if (process.argv.includes("--prune")) {
  // Label names are case-insensitive on GitHub, so `Help Wanted` and `help wanted` are the same label.
  const wanted = new Set(labels.map((label) => label.name.toLowerCase()));
  const existing = JSON.parse(
    gh([
      "api",
      "--paginate",
      "--slurp",
      "repos/{owner}/{repo}/labels?per_page=100",
    ]),
  ).flat();
  for (const { name } of existing) {
    if (!wanted.has(name.toLowerCase())) {
      gh(["label", "delete", name, "--yes"]);
      console.log(`deleted ${name}`);
    }
  }
}
