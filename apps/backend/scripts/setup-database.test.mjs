import assert from "node:assert/strict"
import test from "node:test"

let bootstrap = {}

try {
  bootstrap = await import("./setup-database.mjs")
} catch (error) {
  if (
    error?.code !== "ERR_MODULE_NOT_FOUND" ||
    !error.message.includes("setup-database.mjs")
  ) {
    throw error
  }
}

function getFunction(name) {
  assert.equal(typeof bootstrap[name], "function", `${name} must be exported`)
  return bootstrap[name]
}

function makeDatabaseClient(query, onClose = () => {}) {
  return {
    connect: async () => {},
    query,
    end: async () => {
      onClose()
    },
  }
}

test("rejectsDatabaseUrlNameMismatch", async () => {
  let clientCreated = false

  await assert.rejects(
    getFunction("setupDatabase")(
      {
        DATABASE_ADMIN_URL: "postgres://admin:secret@localhost/postgres",
        DATABASE_URL: "postgres://app:secret@localhost/store_db",
        DATABASE_NAME: "different_db",
      },
      {
        createClient: () => {
          clientCreated = true
          throw new Error("should not connect")
        },
        runMigrations: async () => {},
      },
    ),
    /DATABASE_NAME must match/,
  )

  assert.equal(clientCreated, false)
})

test("rejectsNonPostgresDatabaseUrl", async () => {
  let clientCreated = false

  await assert.rejects(
    getFunction("setupDatabase")(
      {
        DATABASE_ADMIN_URL: "postgres://admin:secret@localhost/postgres",
        DATABASE_URL: "mysql://app:secret@localhost/store_db",
        DATABASE_NAME: "store_db",
      },
      {
        createClient: () => {
          clientCreated = true
          throw new Error("should not connect")
        },
        runMigrations: async () => {},
      },
    ),
    /DATABASE_URL must use PostgreSQL/,
  )

  assert.equal(clientCreated, false)
})

test("quotesDatabaseIdentifier", async () => {
  const statements = []
  const result = await getFunction("createDatabaseIfMissing")({
    adminUrl: "postgres://admin:secret@localhost/postgres",
    databaseName: 'parts"catalog',
    createClient: () =>
      makeDatabaseClient(async (text, values) => {
        statements.push({ text, values })
        return { rows: [] }
      }),
  })

  assert.equal(result, "created")
  assert.deepEqual(statements, [
    {
      text: "SELECT 1 FROM pg_database WHERE datname = $1",
      values: ['parts"catalog'],
    },
    {
      text: 'CREATE DATABASE "parts""catalog"',
      values: undefined,
    },
  ])
})

test("doesNotRecreateExistingDatabase", async () => {
  const statements = []
  const result = await getFunction("createDatabaseIfMissing")({
    adminUrl: "postgres://admin:secret@localhost/postgres",
    databaseName: "store_db",
    createClient: () =>
      makeDatabaseClient(async (text, values) => {
        statements.push({ text, values })
        return text.startsWith("SELECT")
          ? { rows: [{ "?column?": 1 }] }
          : { rows: [] }
      }),
  })

  assert.equal(result, "exists")
  assert.equal(statements.length, 1)
  assert.deepEqual(statements[0].values, ["store_db"])
})

test("skipsMigrationAfterCreationFailure", async () => {
  let migrationCalled = false
  const setupDatabase = getFunction("setupDatabase")

  await assert.rejects(
    setupDatabase(
      {
        DATABASE_ADMIN_URL: "postgres://admin:secret@localhost/postgres",
        DATABASE_URL: "postgres://app:secret@localhost/store_db",
        DATABASE_NAME: "store_db",
      },
      {
        createClient: () =>
          makeDatabaseClient(async (text) => {
            if (text.startsWith("SELECT")) return { rows: [] }
            throw new Error("database creation failed")
          }),
        runMigrations: async () => {
          migrationCalled = true
        },
      },
    ),
    /database creation failed/,
  )

  assert.equal(migrationCalled, false)
})

test("surfacesMigrationFailure", async () => {
  let closed = false
  const setupDatabase = getFunction("setupDatabase")

  await assert.rejects(
    setupDatabase(
      {
        DATABASE_ADMIN_URL: "postgres://admin:secret@localhost/postgres",
        DATABASE_URL: "postgres://app:secret@localhost/store_db",
        DATABASE_NAME: "store_db",
      },
      {
        createClient: () =>
          makeDatabaseClient(
            async () => ({ rows: [] }),
            () => {
              closed = true
            },
          ),
        runMigrations: async () => {
          throw new Error("migration failed")
        },
      },
    ),
    /migration failed/,
  )

  assert.equal(closed, true)
})
