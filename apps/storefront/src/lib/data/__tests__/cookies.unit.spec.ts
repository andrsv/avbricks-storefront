import { createHmac } from "node:crypto"
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals"

jest.doMock("server-only", () => ({}))
jest.doMock("next/headers", () => ({
  cookies: jest.fn(),
  headers: jest.fn(),
}))

const signingSecret = "unit-test-tenant-signing-secret-123456"
const requestHost = "shop.localhost:8000"

describe("getAuthHeaders", () => {
  let getAuthHeaders: typeof import("../cookies").getAuthHeaders
  let headersMock: jest.MockedFunction<typeof import("next/headers").headers>
  let cookiesMock: jest.MockedFunction<typeof import("next/headers").cookies>
  const originalSigningSecret = process.env.TENANT_CONTEXT_SIGNING_SECRET

  beforeAll(async () => {
    const nextHeaders = await import("next/headers")
    headersMock = jest.mocked(nextHeaders.headers)
    cookiesMock = jest.mocked(nextHeaders.cookies)
    getAuthHeaders = (await import("../cookies")).getAuthHeaders
  })

  beforeEach(() => {
    process.env.TENANT_CONTEXT_SIGNING_SECRET = signingSecret
    headersMock.mockResolvedValue(new Headers({ host: requestHost }))
    cookiesMock.mockReset()
  })

  afterEach(() => {
    if (originalSigningSecret === undefined) {
      delete process.env.TENANT_CONTEXT_SIGNING_SECRET
    } else {
      process.env.TENANT_CONTEXT_SIGNING_SECRET = originalSigningSecret
    }
  })

  it("adds a signed tenant host when an explicit auth token is supplied", async () => {
    const result = await getAuthHeaders("customer-token")

    expect(result).toEqual({
      "x-storefront-host": requestHost,
      "x-storefront-signature": createHmac("sha256", signingSecret)
        .update(requestHost)
        .digest("hex"),
      authorization: "Bearer customer-token",
    })
    expect(cookiesMock).not.toHaveBeenCalled()
  })
})
