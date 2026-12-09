export const REPO = "306-Technologies/waylo-commerce"

const OWN_FLAGS = new Set(["--branch", "--repo"])

// The first bare argument is the folder; --branch and --repo are ours; everything else goes to `pnpm waylo:setup`.
export function parseArgs(argv) {
  const result = { directory: "", branch: "main", repo: REPO, setupArgs: [] }
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]
    if (OWN_FLAGS.has(arg)) {
      result[arg.slice(2)] = argv[++index] ?? ""
    } else if (!arg.startsWith("-") && !result.directory && !result.setupArgs.length) {
      result.directory = arg
    } else {
      result.setupArgs.push(arg)
    }
  }
  return result
}

export function cloneUrls(repo) {
  if (/^(https?:|git@|\/|\.)/.test(repo)) return [repo]
  return [`https://github.com/${repo}.git`, `git@github.com:${repo}.git`]
}

export function isValidDirectory(name) {
  return name === "." || (/^[A-Za-z0-9._-]+$/.test(name) && name !== "..")
}

// Files an OS leaves in a new folder; they don't stop a download into it.
export const IGNORED_FILES = new Set([".DS_Store", "Thumbs.db", "desktop.ini"])

export function blockingFiles(names) {
  return names.filter((name) => !IGNORED_FILES.has(name))
}

export const DEFAULT_DIRECTORY = "waylo-commerce"

// The first of waylo-commerce, waylo-commerce-2, ... that doesn't exist or is empty, so pressing Enter always works.
export function defaultDirectory(isUsable) {
  for (let suffix = 1; ; suffix++) {
    const name = suffix === 1 ? DEFAULT_DIRECTORY : `${DEFAULT_DIRECTORY}-${suffix}`
    if (isUsable(name)) return name
  }
}
