import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const here = dirname(fileURLToPath(import.meta.url))
const plan = readFileSync(
  join(here, "2026-12-01-multi-tenant-bricqer-storefront.md"),
  "utf8"
)

const workItems = plan
  .split(/^### /m)
  .slice(1)
  .map((section) => section.split(/^## /m)[0])

test("every work item has Source, Prerequisites and Verification", () => {
  assert.ok(workItems.length >= 3)
  for (const item of workItems) {
    for (const label of ["**Source:**", "**Prerequisites", "**Verification:**"]) {
      assert.ok(item.includes(label), `${item.split("\n")[0]} lacks ${label}`)
    }
  }
})

test("Bricqer item lists onboarding, contract and encryption prerequisites", () => {
  const bricqer = workItems.find((item) => item.startsWith("W2"))
  assert.ok(bricqer)
  assert.match(bricqer, /written onboarding approval/i)
  assert.match(bricqer, /API contract/i)
  assert.match(bricqer, /encryption/i)
  assert.match(bricqer, /deferred/i)
})

test("payment capture is stated as disabled", () => {
  assert.match(plan, /Payment capture[^.]*(disabled|stay disabled)/i)
})

test("plan names this repository, not the old destination", () => {
  assert.doesNotMatch(plan, /Create `[^`]*avbricks-vue3\\storefront`/)
  assert.match(plan, /superseded by this repository/)
})

test("omitted-task table covers Tasks 1 to 4 and has no secret-looking values", () => {
  for (const n of [1, 2, 3, 4]) {
    assert.match(plan, new RegExp(`\\| Task ${n}:`))
  }
  assert.doesNotMatch(plan, /(sk_live|secret_key|password\s*=|BEGIN [A-Z ]*PRIVATE KEY)/i)
})
