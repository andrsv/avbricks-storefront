import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { expect, jest, test } from "@jest/globals"
import {
  createMockBricklinkAdminHandlers,
  type ImportRouteRequest,
} from "../route"

function createRequest(options: {
  actorType?: string
  authenticated?: boolean
  body?: unknown
} = {}) {
  const authContext = options.authenticated
    ? {
        actor_type: options.actorType ?? "user",
        actor_id: "admin-user-1",
        auth_identity_id: "identity-1",
        app_metadata: {},
        user_metadata: {},
      }
    : undefined
  return {
    auth_context: authContext,
    body: options.body,
    scope: {},
  } as unknown as ImportRouteRequest
}

function createResponse() {
  const json = jest.fn()
  const response = {
    status: jest.fn().mockReturnThis(),
    json,
  } as unknown as MedusaResponse
  return { response, json }
}

function createHandlers() {
  const resolveTenantId = jest
    .fn<(req: ImportRouteRequest) => Promise<string>>()
    .mockResolvedValue("tenant_demo")
  const runWorkflow = jest
    .fn<
      (
        container: MedusaContainer,
        input: {
          tenant_id: string
          action: "preview" | "select" | "confirm" | "reset" | "runs" | "remote_update"
          inventory_ids?: string[]
        },
      ) => Promise<{ result: unknown }>
    >()
    .mockResolvedValue({ result: { ok: true } })
  return {
    handlers: createMockBricklinkAdminHandlers({
      resolveTenantId,
      runWorkflow,
    }),
    resolveTenantId,
    runWorkflow,
  }
}

test("serves a preview and role result to an authenticated Admin actor", async () => {
  const { handlers, runWorkflow } = createHandlers()
  const req = createRequest({ authenticated: true })
  const { response, json } = createResponse()

  await handlers.preview(req, response)

  expect(runWorkflow).toHaveBeenCalledWith(
    req.scope,
    { tenant_id: "tenant_demo", action: "preview" },
  )
  expect(response.status).toHaveBeenCalledWith(200)
  expect(json).toHaveBeenCalledWith({ ok: true })
})

test("saves only validated string inventory identities for selection", async () => {
  const { handlers, runWorkflow, resolveTenantId } = createHandlers()
  const req = createRequest({
    authenticated: true,
    body: { inventory_ids: ["100001", "100002"] },
  })
  const { response } = createResponse()

  await handlers.updateSelection(req, response)

  expect(resolveTenantId).toHaveBeenCalledTimes(1)
  expect(runWorkflow).toHaveBeenCalledWith(
    req.scope,
    {
      tenant_id: "tenant_demo",
      action: "select",
      inventory_ids: ["100001", "100002"],
    },
  )
  expect(response.status).toHaveBeenCalledWith(200)
})

test("confirms local changes for an authenticated operator", async () => {
  const { handlers, runWorkflow } = createHandlers()
  const req = createRequest({ authenticated: true, body: { action: "confirm" } })
  const { response } = createResponse()

  await handlers.confirm(req, response)

  expect(runWorkflow).toHaveBeenCalledWith(
    req.scope,
    { tenant_id: "tenant_demo", action: "confirm" },
  )
  expect(response.status).toHaveBeenCalledWith(200)
})

test("returns persisted import-run status and failure details to an Admin actor", async () => {
  const { handlers, runWorkflow } = createHandlers()
  const req = createRequest({ authenticated: true })
  const { response, json } = createResponse()
  const runs = [
    {
      id: "run_1",
      status: "rollback_failed",
      selected_count: 2,
      completed_count: 1,
      failure_message: "Second item failed",
      rollback_failure_message: "Product restoration failed",
    },
  ]
  runWorkflow.mockResolvedValueOnce({ result: { runs } })

  await handlers.history(req, response)

  expect(runWorkflow).toHaveBeenCalledWith(
    req.scope,
    { tenant_id: "tenant_demo", action: "runs" },
  )
  expect(json).toHaveBeenCalledWith({ runs })
})

test("denies buyer and unauthenticated actors before tenant lookup or writes", async () => {
  const { handlers, resolveTenantId, runWorkflow } = createHandlers()
  const { response } = createResponse()

  await expect(
    handlers.preview(createRequest(), response),
  ).rejects.toThrow("Authenticated Medusa Admin user access is required")
  await expect(
    handlers.confirm(
      createRequest({ authenticated: true, actorType: "customer" }),
      response,
    ),
  ).rejects.toThrow("Authenticated Medusa Admin user access is required")

  expect(resolveTenantId).not.toHaveBeenCalled()
  expect(runWorkflow).not.toHaveBeenCalled()
})

test("rejects remote updates and malformed selections before any workflow write", async () => {
  const { handlers, resolveTenantId, runWorkflow } = createHandlers()
  const { response } = createResponse()

  await expect(
    handlers.confirm(
      createRequest({
        authenticated: true,
        body: { action: "remote_update" },
      }),
      response,
    ),
  ).rejects.toThrow("Remote BrickLink updates are disabled")
  await expect(
    handlers.updateSelection(
      createRequest({
        authenticated: true,
        body: { inventory_ids: [100001] },
      }),
      response,
    ),
  ).rejects.toThrow("inventory_ids must be an array")
  await expect(
    handlers.rejectRemoteUpdate(
      createRequest({ authenticated: true }),
    ),
  ).rejects.toThrow("Remote BrickLink updates are disabled")

  expect(resolveTenantId).not.toHaveBeenCalled()
  expect(runWorkflow).not.toHaveBeenCalled()
})

test("rejects unknown confirmation actions instead of silently confirming", async () => {
  const { handlers, resolveTenantId, runWorkflow } = createHandlers()
  const { response } = createResponse()

  await expect(
    handlers.confirm(
      createRequest({ authenticated: true, body: { action: "unknown" } }),
      response,
    ),
  ).rejects.toThrow("Confirmation action must be confirm")
  expect(resolveTenantId).not.toHaveBeenCalled()
  expect(runWorkflow).not.toHaveBeenCalled()
})
