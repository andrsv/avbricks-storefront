import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import pg from "pg"

const { Client } = pg
const require = createRequire(import.meta.url)
const backendDirectory = fileURLToPath(new URL("../", import.meta.url))

function defaultCreateClient(connectionString) {
  return new Client({ connectionString })
}

function runMedusaMigrations(env) {
  const medusaCliPath = require.resolve("@medusajs/cli/cli.js")
  execFileSync(process.execPath, [medusaCliPath, "db:migrate"], {
    cwd: backendDirectory,
    env,
    stdio: "inherit",
  })
}

export async function createDatabaseIfMissing({
  adminUrl,
  databaseName,
  createClient = defaultCreateClient,
}) {
  if (!databaseName || databaseName.includes("\0")) {
    throw new Error("DATABASE_NAME must be a non-empty PostgreSQL identifier")
  }

  const client = createClient(adminUrl)

  try {
    await client.connect()
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [databaseName],
    )

    if (result.rows.length > 0) {
      return "exists"
    }

    const quotedDatabaseName = `"${databaseName.replaceAll('"', '""')}"`
    await client.query(`CREATE DATABASE ${quotedDatabaseName}`)
    return "created"
  } finally {
    await client.end()
  }
}

export async function setupDatabase(
  env = process.env,
  dependencies = {
    createClient: defaultCreateClient,
    runMigrations: runMedusaMigrations,
  },
) {
  const {
    DATABASE_ADMIN_URL: adminUrl,
    DATABASE_URL: databaseUrl,
    DATABASE_NAME: databaseName,
  } = env

  if (!adminUrl) {
    throw new Error("DATABASE_ADMIN_URL is required")
  }
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required")
  }
  if (!databaseName) {
    throw new Error("DATABASE_NAME is required")
  }

  let parsedDatabaseUrl
  try {
    parsedDatabaseUrl = new URL(databaseUrl)
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL connection URL")
  }

  if (!["postgres:", "postgresql:"].includes(parsedDatabaseUrl.protocol)) {
    throw new Error("DATABASE_URL must use PostgreSQL")
  }

  let urlDatabaseName
  try {
    urlDatabaseName = decodeURIComponent(parsedDatabaseUrl.pathname.slice(1))
  } catch {
    throw new Error("DATABASE_URL contains an invalid encoded database name")
  }

  if (databaseName !== urlDatabaseName) {
    throw new Error(
      "DATABASE_NAME must match the database name in DATABASE_URL",
    )
  }

  const {
    createClient = defaultCreateClient,
    runMigrations = runMedusaMigrations,
  } = dependencies

  await createDatabaseIfMissing({ adminUrl, databaseName, createClient })
  await runMigrations(env)
}

const isMain =
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url

if (isMain) {
  const { loadEnv } = await import("@medusajs/framework/utils")
  loadEnv(process.env.NODE_ENV || "development", process.cwd())
  await setupDatabase()
}
