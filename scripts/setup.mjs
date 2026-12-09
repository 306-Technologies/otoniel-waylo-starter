// Sets up Waylo Commerce on a laptop: asks for the services (or runs them in Docker), writes the env files, migrates,
// creates the admin user and the storefront key, then starts the API and storefront.
//
//   pnpm waylo:setup
//   pnpm waylo:setup --docker --email admin@example.com --password <password> --no-start
import { spawn, spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs"
import { connect, createServer } from "node:net"
import { join } from "node:path"
import { createInterface } from "node:readline/promises"
import { databaseName, isUrl, renderEnv } from "./setup/env-file.mjs"

const ROOT = join(import.meta.dirname, "..")
const API_ENV = join(ROOT, "apps/api/.env")
const WEB_ENV = join(ROOT, "apps/web/.env.local")
const COMPOSE_ENV = join(ROOT, ".env")
const BUCKET = "waylo-local"

const LOCAL = {
  database: "postgres://postgres:postgres@localhost:5442/waylo_commerce",
  redis: "redis://localhost:6389",
  typesense: { url: "http://localhost:8118", key: "local-typesense-key" },
  storage: {
    endpoint: "http://localhost:3900",
    region: "garage",
    bucket: BUCKET,
    fileUrl: `http://${BUCKET}.web.garage.localhost:3902`,
  },
}

const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const option = (name) => {
  const index = args.indexOf(`--${name}`)
  return index >= 0 ? args[index + 1] : undefined
}

const rl = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null
// Piped answers (scripts, CI) are read up front, one per question, because readline drops lines that arrive
// before a question is asked.
const piped = process.stdin.isTTY ? null : readFileSync(0, "utf8").split("\n")
const prompt = async (text) => {
  if (!piped) return rl.question(text)
  const answer = piped.shift() ?? ""
  say(`${text}${answer}`)
  return answer
}
const say = (text = "") => console.log(text)
const step = (text) => say(`\n→ ${text}`)
const fail = (text) => {
  console.error(`\n✖ ${text}`)
  process.exit(1)
}

async function ask(question, fallback = "") {
  const hint = fallback ? ` (${fallback})` : ""
  const answer = (await prompt(`${question}${hint}: `)).trim()
  return answer || fallback
}

async function confirm(question, yes = true) {
  const answer = (await prompt(`${question} ${yes ? "(Y/n)" : "(y/N)"}: `)).trim().toLowerCase()
  return answer ? answer.startsWith("y") : yes
}

// Typed characters aren't echoed. Falls back to a plain question when stdin isn't a terminal.
async function askSecret(question) {
  if (piped) {
    const answer = piped.shift() ?? ""
    say(`${question}: ********`)
    return answer
  }
  rl.pause()
  process.stdout.write(`${question}: `)
  process.stdin.setRawMode(true)
  process.stdin.resume()
  let value = ""
  return new Promise((resolve) => {
    const onData = (chunk) => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\r" || char === "\n") {
          process.stdin.setRawMode(false)
          process.stdin.off("data", onData)
          process.stdout.write("\n")
          rl.resume()
          resolve(value)
          return
        }
        if (char === "\u0003") {
          process.exit(130)
        }
        value = char === "\u007f" ? value.slice(0, -1) : value + char
      }
    }
    process.stdin.on("data", onData)
  })
}

async function askUrl(question, protocols, { fallback, optional }) {
  for (;;) {
    const value = await ask(question, fallback)
    if (!value && optional) return ""
    if (isUrl(value, protocols)) return value
    say(`  That doesn't look like a ${protocols[0]}:// URL. Try again.`)
  }
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { cwd: ROOT, stdio: "inherit", ...options })
  if (result.status !== 0) {
    fail(`${command} ${commandArgs.join(" ")} failed`)
  }
}

function capture(command, commandArgs, options = {}) {
  return spawnSync(command, commandArgs, { cwd: ROOT, encoding: "utf8", ...options })
}

function hasDocker() {
  return capture("docker", ["info"]).status === 0 && capture("docker", ["compose", "version"]).status === 0
}

function checkNode() {
  const [major, minor] = process.versions.node.split(".").map(Number)
  if (major < 22 || (major === 22 && minor < 22)) {
    fail(`Node 22.22 or newer is needed (you have ${process.versions.node}).`)
  }
}

function readEnvFile(path) {
  if (!existsSync(path)) return {}
  return Object.fromEntries(
    readFileSync(path, "utf8")
      .split("\n")
      .map((line) => line.match(/^([A-Z_]+)=(.*)$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value])
  )
}

// Keeps the Garage secrets across runs, so a second setup reuses the same key and bucket.
function garageSecrets() {
  const saved = readEnvFile(COMPOSE_ENV)
  const secrets = {
    GARAGE_RPC_SECRET: saved.GARAGE_RPC_SECRET || randomBytes(32).toString("hex"),
    GARAGE_KEY_ID: saved.GARAGE_KEY_ID || `GK${randomBytes(12).toString("hex")}`,
    GARAGE_SECRET_KEY: saved.GARAGE_SECRET_KEY || randomBytes(32).toString("hex"),
  }
  writeFileSync(COMPOSE_ENV, `${renderEnv(existsSync(COMPOSE_ENV) ? readFileSync(COMPOSE_ENV, "utf8") : "", secrets).trim()}\n`)
  return secrets
}

function garage(garageArgs) {
  return capture("docker", ["compose", "exec", "-T", "garage", "/garage", ...garageArgs])
}

function bootstrapGarage({ GARAGE_KEY_ID, GARAGE_SECRET_KEY }) {
  for (let attempt = 0; garage(["status"]).status !== 0; attempt++) {
    if (attempt > 30) fail("Garage didn't start. See `docker compose logs garage`.")
    spawnSync("sleep", ["1"])
  }
  if (garage(["status"]).stdout.includes("NO ROLE ASSIGNED")) {
    const node = garage(["node", "id", "-q"]).stdout.trim().split("@")[0]
    if (garage(["layout", "assign", "-z", "dc1", "-c", "1G", node]).status !== 0) fail("Couldn't assign the Garage layout.")
    if (garage(["layout", "apply", "--version", "1"]).status !== 0) fail("Couldn't apply the Garage layout.")
  }
  if (garage(["key", "info", GARAGE_KEY_ID]).status !== 0) {
    if (garage(["key", "import", "--yes", GARAGE_KEY_ID, GARAGE_SECRET_KEY, "-n", BUCKET]).status !== 0) {
      fail("Couldn't create the Garage access key.")
    }
  }
  if (garage(["bucket", "info", BUCKET]).status !== 0 && garage(["bucket", "create", BUCKET]).status !== 0) {
    fail("Couldn't create the Garage bucket.")
  }
  garage(["bucket", "allow", "--read", "--write", "--owner", BUCKET, "--key", GARAGE_KEY_ID])
  garage(["bucket", "website", "--allow", BUCKET])
}

function answers(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host })
    const done = (open) => {
      socket.destroy()
      resolve(open)
    }
    socket.once("connect", () => done(true))
    socket.once("error", () => done(false))
    socket.setTimeout(500, () => done(false))
  })
}

function canListen(port) {
  return new Promise((resolve) => {
    const server = createServer()
    server.once("error", () => resolve(false))
    server.listen(port, () => server.close(() => resolve(true)))
  })
}

// A dev server bound to localhost only (IPv4 or IPv6) doesn't block listening on all addresses, so also try to
// connect to it.
async function isPortFree(port) {
  const [ipv4, ipv6] = await Promise.all([answers(port, "127.0.0.1"), answers(port, "::1")])
  return !ipv4 && !ipv6 && (await canListen(port))
}

// The first free port from `start`, skipping the CMS's 8001.
async function freePort(start) {
  for (let port = start; ; port++) {
    if (port !== 8001 && (await isPortFree(port))) return port
  }
}

function backup(path) {
  if (existsSync(path)) {
    const copy = `${path}.backup-${new Date().toISOString().replace(/[:.]/g, "-")}`
    copyFileSync(path, copy)
    say(`  Saved the old ${path.replace(`${ROOT}/`, "")} as ${copy.replace(`${ROOT}/`, "")}`)
  }
}

function writeEnv(path, templatePath, values) {
  backup(path)
  writeFileSync(path, renderEnv(readFileSync(templatePath, "utf8"), values))
}

function medusa(medusaArgs, options = {}) {
  return spawnSync("pnpm", ["--filter", "@waylo-commerce/api", "exec", "medusa", ...medusaArgs], {
    cwd: ROOT,
    encoding: "utf8",
    ...options,
  })
}

async function chooseServices(docker) {
  if (docker && (flag("docker") || (!flag("manual") && (await confirm(
    "Docker is running. Run Postgres, Redis, file storage (Garage) and search (Typesense) in Docker and fill in every setting for you?"
  ))))) {
    return { database: LOCAL.database, redis: LOCAL.redis, typesense: LOCAL.typesense, storage: "docker", services: ["postgres", "redis", "typesense", "garage"] }
  }

  say("\nEnter each service's connection details." + (docker ? " Press Enter to run that one in Docker instead." : ""))
  const services = []
  const local = (name, value) => {
    services.push(name)
    return value
  }

  const databaseInput = await askUrl("Postgres URL (postgres://user:password@host:5432/database)", ["postgres", "postgresql"], {
    optional: docker,
  })
  const database = databaseInput || local("postgres", LOCAL.database)

  const redisInput = await ask(`Redis URL (redis://host:6379)${docker ? ", Enter for Docker," : ""} or "none" to skip`)
  const redis =
    redisInput === "none"
      ? ""
      : redisInput
        ? isUrl(redisInput, ["redis", "rediss"]) ? redisInput : fail("That isn't a redis:// URL.")
        : docker ? local("redis", LOCAL.redis) : ""

  let storage = ""
  const storageInput = await ask(
    `File storage: S3-compatible endpoint, e.g. Garage (http://host:3900)${docker ? ', "docker" for a local Garage,' : ""} or Enter to keep uploads on this disk`
  )
  if (storageInput === "docker" && docker) {
    storage = local("garage", "docker")
  } else if (storageInput) {
    storage = {
      endpoint: storageInput,
      bucket: await ask("Bucket"),
      region: await ask("Region", "garage"),
      accessKey: await ask("Access key ID"),
      secretKey: await askSecret("Secret access key"),
      fileUrl: await ask("Public URL files are served from (for example the bucket's web endpoint)"),
    }
  }

  let typesense = null
  const typesenseInput = await ask(
    `Typesense URL for search${docker ? ', "docker" for a local one,' : ""} or Enter to search with Postgres`
  )
  if (typesenseInput === "docker" && docker) {
    typesense = local("typesense", LOCAL.typesense)
  } else if (typesenseInput) {
    typesense = { url: typesenseInput, key: await askSecret("Typesense API key") }
  }

  return { database, redis, typesense, storage, services }
}

async function adminLogin() {
  const email = option("email") || (await ask("Admin email"))
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) fail("That isn't an email address.")
  let password = option("password")
  while (!password) {
    const first = await askSecret("Admin password (8+ characters)")
    if (first.length < 8) {
      say("  At least 8 characters, please.")
      continue
    }
    if ((await askSecret("Repeat the password")) === first) {
      password = first
    } else {
      say("  The passwords don't match. Try again.")
    }
  }
  return { email, password }
}

async function main() {
  say("Waylo Commerce setup\n")
  checkNode()
  const docker = hasDocker()
  if (!docker) say("Docker isn't running, so you'll enter each service's URL. Start Docker to have setup run them for you.\n")

  const choice = await chooseServices(docker)
  const storeName = option("store-name") || (flag("docker") ? "Waylo Commerce" : await ask("Store name", "Waylo Commerce"))
  const admin = await adminLogin()

  step("Installing dependencies")
  run("pnpm", ["install"])

  const secrets = choice.services.includes("garage") ? garageSecrets() : null
  if (choice.services.length) {
    step(`Starting ${choice.services.join(", ")} in Docker`)
    const profiles = choice.services.includes("garage") ? ["--profile", "storage"] : []
    run("docker", ["compose", ...profiles, "up", "-d", ...choice.services])
  }
  if (secrets) {
    step("Creating the file storage bucket and key in Garage")
    bootstrapGarage(secrets)
  }

  const storage =
    choice.storage === "docker"
      ? { ...LOCAL.storage, accessKey: secrets.GARAGE_KEY_ID, secretKey: secrets.GARAGE_SECRET_KEY }
      : choice.storage

  const apiPort = await freePort(9000)
  const webPort = await freePort(8000)
  if (apiPort !== 9000) say(`\n  Port 9000 is in use, so the API and admin will run on ${apiPort}.`)
  if (webPort !== 8000) say(`\n  Port 8000 is in use, so the storefront will run on ${webPort}.`)
  const apiUrl = `http://localhost:${apiPort}`
  const webUrl = `http://localhost:${webPort}`

  step("Writing apps/api/.env")
  // Existing signing secrets are kept, so running setup again doesn't sign everyone out.
  const previous = readEnvFile(API_ENV)
  writeEnv(API_ENV, join(ROOT, "apps/api/.env.template"), {
    PORT: apiPort,
    STORE_CORS: webUrl,
    ADMIN_CORS: `http://localhost:5173,${apiUrl}`,
    AUTH_CORS: `http://localhost:5173,${apiUrl},${webUrl}`,
    DATABASE_URL: choice.database,
    REDIS_URL: choice.redis,
    JWT_SECRET: previous.JWT_SECRET || randomBytes(32).toString("hex"),
    COOKIE_SECRET: previous.COOKIE_SECRET || randomBytes(32).toString("hex"),
    S3_BUCKET: storage ? storage.bucket : "",
    S3_FILE_URL: storage ? storage.fileUrl : "",
    S3_ENDPOINT: storage ? storage.endpoint : "",
    S3_REGION: storage ? storage.region : "",
    S3_ACCESS_KEY_ID: storage ? storage.accessKey : "",
    S3_SECRET_ACCESS_KEY: storage ? storage.secretKey : "",
    TYPESENSE_URL: choice.typesense ? choice.typesense.url : "",
    TYPESENSE_API_KEY: choice.typesense ? choice.typesense.key : "",
  })

  step("Building the plugins")
  run("pnpm", ["turbo", "run", "build", "--filter=@waylo-commerce/api^..."])

  if (choice.services.includes("postgres")) {
    for (let attempt = 0; capture("docker", ["compose", "exec", "-T", "postgres", "pg_isready", "-U", "postgres"]).status !== 0; attempt++) {
      if (attempt > 30) fail("Postgres didn't start. See `docker compose logs postgres`.")
      spawnSync("sleep", ["1"])
    }
  }

  step(`Creating the database "${databaseName(choice.database)}" if it doesn't exist`)
  medusa(["db:create", "--db", databaseName(choice.database), "--no-interactive"], { stdio: "inherit" })

  step("Running migrations and the first-run seed")
  run("pnpm", ["db:migrate"])

  step(`Creating the admin user ${admin.email}`)
  const user = medusa(["user", "-e", admin.email, "-p", admin.password])
  if (user.status !== 0) {
    const output = `${user.stdout}${user.stderr}`
    if (!output.includes("already exists")) fail(`Couldn't create the admin user:\n${output.trim().split("\n").slice(-5).join("\n")}`)
    say("  That user already exists; its password wasn't changed.")
  }

  step("Reading the storefront's publishable key")
  const exec = medusa(["exec", "./src/scripts/print-publishable-key.ts"])
  const publishableKey = (exec.stdout.match(/WAYLO_PUBLISHABLE_KEY=(\S+)/) ?? [])[1]
  if (!publishableKey) fail(`Couldn't read the publishable key:\n${exec.stderr.trim()}`)

  step("Writing apps/web/.env.local")
  writeEnv(WEB_ENV, join(ROOT, "apps/web/.env.template"), {
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: publishableKey,
    NEXT_PUBLIC_STORE_NAME: storeName,
    WEB_PORT: webPort,
    NEXT_PUBLIC_MEDUSA_BACKEND_URL: apiUrl,
    NEXT_PUBLIC_BASE_URL: webUrl,
    TENANT_ID: "local",
  })

  say(`
✔ Waylo Commerce is set up.

  Admin       ${apiUrl}/app   (${admin.email})
  Storefront  ${webUrl}/dk
  Start later pnpm dev:api   and   pnpm dev:web`)

  if (flag("no-start") || !(await confirm("\nStart the API and storefront now?"))) {
    rl?.close()
    return
  }
  rl?.close()
  const children = ["dev:api", "dev:web"].map((script) => spawn("pnpm", [script], { cwd: ROOT, stdio: "inherit" }))
  const stop = () => children.forEach((child) => child.kill("SIGINT"))
  process.on("SIGINT", stop)
  process.on("SIGTERM", stop)
}

main().catch((error) => {
  rl?.close()
  fail(error instanceof Error ? error.message : String(error))
})

