#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import { existsSync, readdirSync, rmSync } from "node:fs"
import { resolve } from "node:path"
import { createInterface } from "node:readline/promises"
import { blockingFiles, cloneUrls, defaultDirectory, IGNORED_FILES, isValidDirectory, parseArgs } from "./args.mjs"

const fail = (text) => {
  console.error(`\n✖ ${text}`)
  process.exit(1)
}

const [major, minor] = process.versions.node.split(".").map(Number)
if (major < 22 || (major === 22 && minor < 22)) {
  fail(`Node 22.22 or newer is needed (you have ${process.versions.node}).`)
}
if (spawnSync("git", ["--version"]).status !== 0) {
  fail("git is needed to download Waylo Commerce. Install it and run this again.")
}

const options = parseArgs(process.argv.slice(2))
const isUsable = (name) => !existsSync(resolve(name)) || !blockingFiles(readdirSync(resolve(name))).length
if (!options.directory) {
  const fallback = defaultDirectory(isUsable)
  if (process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const answer = await rl.question(`Project folder, or . for this one (${fallback}): `).catch(() => process.exit(130))
    options.directory = answer.trim() || fallback
    rl.close()
  } else {
    options.directory = fallback
  }
}
if (!isValidDirectory(options.directory)) {
  fail(`"${options.directory}" isn't a usable folder name. Use letters, digits, dots, dashes or underscores, or "." for this folder.`)
}
const target = resolve(options.directory)
if (existsSync(target)) {
  const present = readdirSync(target)
  if (blockingFiles(present).length) {
    fail(`${target} isn't empty. Use an empty folder, or name a new one: npm create waylo-commerce@latest my-store`)
  }
  // git only clones into an empty folder.
  present.filter((name) => IGNORED_FILES.has(name)).forEach((name) => rmSync(resolve(target, name)))
}

console.log(`\nDownloading Waylo Commerce into ${target}\n`)
const cloned = cloneUrls(options.repo).some(
  (url) =>
    spawnSync("git", ["clone", "--depth", "1", "--branch", options.branch, url, target], { stdio: "inherit" }).status === 0
)
if (!cloned) {
  fail(
    `Couldn't download ${options.repo}. Check your internet connection and run this again. ` +
      "If the repository is private, you need access to it on GitHub: sign in with `gh auth login` or add an SSH key."
  )
}
spawnSync("git", ["remote", "rename", "origin", "upstream"], { cwd: target })

// Corepack ships with Node and pins the pnpm version the repo asks for, so pnpm doesn't have to be installed.
const pnpm = spawnSync("corepack", ["--version"]).status === 0 ? ["corepack", ["pnpm"]] : ["npx", ["-y", "pnpm@8.15.9"]]
const setup = spawnSync(pnpm[0], [...pnpm[1], "waylo:setup", ...options.setupArgs], { cwd: target, stdio: "inherit" })
if (setup.status !== 0) {
  fail(`Setup stopped. Fix the problem above, then run \`pnpm waylo:setup\` in ${target}.`)
}