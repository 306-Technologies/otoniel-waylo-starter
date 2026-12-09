import assert from "node:assert/strict"
import { test } from "node:test"
import { databaseName, isUrl, renderEnv } from "./env-file.mjs"

const template = `# Where the API runs
DATABASE_URL=postgres://localhost/old
# Optional
# RUN_MIGRATIONS=
JWT_SECRET=
LOG_LEVEL=`

test("fills known keys, keeps comments, uncomments set keys and appends the rest", () => {
  const out = renderEnv(template, {
    DATABASE_URL: "postgres://u:p@db:5432/shop",
    RUN_MIGRATIONS: "true",
    JWT_SECRET: "abc",
    NEW_KEY: "has space",
  })
  assert.equal(
    out,
    `# Where the API runs
DATABASE_URL=postgres://u:p@db:5432/shop
# Optional
RUN_MIGRATIONS=true
JWT_SECRET=abc
LOG_LEVEL=
NEW_KEY="has space"`
  )
})

test("validates URLs by protocol and reads the database name", () => {
  assert.equal(isUrl("postgres://u:p@h:5432/db", ["postgres", "postgresql"]), true)
  assert.equal(isUrl("redis://h:6379", ["postgres"]), false)
  assert.equal(isUrl("not a url", ["http"]), false)
  assert.equal(databaseName("postgres://u:p@h:5432/waylo?sslmode=disable"), "waylo")
})
