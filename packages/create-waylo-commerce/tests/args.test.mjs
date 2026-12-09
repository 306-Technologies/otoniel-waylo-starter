import assert from "node:assert/strict"
import { test } from "node:test"
import { blockingFiles, cloneUrls, defaultDirectory, isValidDirectory, parseArgs } from "../args.mjs"

test("takes the folder, keeps its own flags and passes the rest to setup", () => {
  assert.deepEqual(parseArgs(["my-store", "--docker", "--email", "a@b.co", "--branch", "next"]), {
    directory: "my-store",
    branch: "next",
    repo: "306-Technologies/waylo-commerce",
    setupArgs: ["--docker", "--email", "a@b.co"],
  })
  assert.equal(parseArgs(["--docker"]).directory, "")
})

test("tries HTTPS then SSH for a GitHub repo, and uses a URL or path as given", () => {
  assert.deepEqual(cloneUrls("acme/shop"), ["https://github.com/acme/shop.git", "git@github.com:acme/shop.git"])
  assert.deepEqual(cloneUrls("/tmp/repo"), ["/tmp/repo"])
})

test("accepts plain folder names and . for the current folder", () => {
  assert.equal(isValidDirectory("my-store"), true)
  assert.equal(isValidDirectory("."), true)
  assert.equal(isValidDirectory("../escape"), false)
  assert.equal(isValidDirectory(".."), false)
})

test("ignores files an OS leaves in a new folder", () => {
  assert.deepEqual(blockingFiles([".DS_Store", "Thumbs.db"]), [])
  assert.deepEqual(blockingFiles([".DS_Store", "notes.txt"]), ["notes.txt"])
})

test("defaults to the first free waylo-commerce folder", () => {
  assert.equal(defaultDirectory(() => true), "waylo-commerce")
  const taken = new Set(["waylo-commerce", "waylo-commerce-2"])
  assert.equal(defaultDirectory((name) => !taken.has(name)), "waylo-commerce-3")
})
