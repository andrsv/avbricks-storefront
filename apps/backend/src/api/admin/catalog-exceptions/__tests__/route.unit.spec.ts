import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { expect, jest, test } from "@jest/globals"
import { GET } from "../route"
import { PATCH } from "../[id]/route"

type Exception = {
  id: string
  source_file: string
  source_row: number
  source_key: string
  source_version: string
  validation_reason: string
  status: string
}

type CatalogAdminService = {
  listImportExceptions: (status: "held") => Promise<Exception[]>
  reviewImportException: (input: ReviewInput) => Promise<Exception>
}

type ReviewInput = {
  exceptionId: string
  actorId: string
  action: "reject" | "resolve"
}

type PatchRequest = AuthenticatedMedusaRequest<{
  action: "reject" | "resolve"
}>

const exception: Exception = {
  id: "exception_1",
  source_file: "parts.csv",
  source_row: 2,
  source_key: "3001",
  source_version: "source-v1",
  validation_reason: "Unknown category",
  status: "held",
}

function createRequest(
  service: CatalogAdminService,
  options: {
    authenticated?: boolean
    action?: unknown
  } = {},
) {
  const authContext = options.authenticated
    ? {
        actor_type: "user",
        actor_id: "admin-user-1",
        auth_identity_id: "identity-1",
        app_metadata: {},
        user_metadata: {},
      }
    : undefined

  return {
    auth_context: authContext,
    params: { id: exception.id },
    body: { action: options.action },
    scope: { resolve: jest.fn(() => service) },
  } as unknown as AuthenticatedMedusaRequest
}

function createResponse() {
  const json = jest.fn()
  const response = {
    status: jest.fn().mockReturnThis(),
    json,
  } as unknown as MedusaResponse
  return { response, json }
}

test("lists held exceptions for an authenticated Admin user", async () => {
  const service: CatalogAdminService = {
    listImportExceptions: jest
      .fn<(status: "held") => Promise<Exception[]>>()
      .mockResolvedValue([exception]),
    reviewImportException: jest.fn<(input: ReviewInput) => Promise<Exception>>(),
  }
  const req = createRequest(service, { authenticated: true })
  const { response, json } = createResponse()

  await GET(req as AuthenticatedMedusaRequest, response)

  expect(service.listImportExceptions).toHaveBeenCalledWith("held")
  expect(response.status).toHaveBeenCalledWith(200)
  expect(json).toHaveBeenCalledWith({ catalog_exceptions: [exception] })
})

test("rejects unauthenticated exception listing", async () => {
  const service: CatalogAdminService = {
    listImportExceptions: jest.fn<
      (status: "held") => Promise<Exception[]>
    >(),
    reviewImportException: jest.fn<
      (input: ReviewInput) => Promise<Exception>
    >(),
  }
  const req = createRequest(service)
  const { response } = createResponse()

  await expect(GET(req as AuthenticatedMedusaRequest, response)).rejects.toThrow(
    "Authenticated Medusa Admin user access is required",
  )
  expect(service.listImportExceptions).not.toHaveBeenCalled()
})

test("records an authenticated reject action and its actor", async () => {
  const rejectedException = { ...exception, status: "rejected" }
  const service: CatalogAdminService = {
    listImportExceptions: jest.fn<
      (status: "held") => Promise<Exception[]>
    >(),
    reviewImportException: jest
      .fn<(input: ReviewInput) => Promise<Exception>>()
      .mockResolvedValue(rejectedException),
  }
  const req = createRequest(service, {
    authenticated: true,
    action: "reject",
  })
  const { response, json } = createResponse()

  await PATCH(req as unknown as PatchRequest, response)

  expect(service.reviewImportException).toHaveBeenCalledWith({
    exceptionId: exception.id,
    actorId: "admin-user-1",
    action: "reject",
  })
  expect(response.status).toHaveBeenCalledWith(200)
  expect(json).toHaveBeenCalledWith({
    catalog_exception: rejectedException,
  })
})

test("rejects invalid and repeated review transitions", async () => {
  const service: CatalogAdminService = {
    listImportExceptions: jest.fn<
      (status: "held") => Promise<Exception[]>
    >(),
    reviewImportException: jest
      .fn<(input: ReviewInput) => Promise<Exception>>()
      .mockRejectedValue(new Error("Only held catalog exceptions can be reviewed")),
  }
  const { response } = createResponse()
  const invalidRequest = createRequest(service, {
    authenticated: true,
    action: "ignore",
  })
  await expect(
    PATCH(invalidRequest as unknown as PatchRequest, response),
  ).rejects.toThrow("Action must be either reject or resolve")
  expect(service.reviewImportException).not.toHaveBeenCalled()

  const repeatedRequest = createRequest(service, {
    authenticated: true,
    action: "reject",
  })
  await expect(
    PATCH(repeatedRequest as unknown as PatchRequest, response),
  ).rejects.toThrow("Only held catalog exceptions can be reviewed")
})
