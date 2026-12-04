import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals"
import { createTenantForwardingHeaders } from "../tenant-context"
import { proxyCatalogImage } from "../catalog-image-proxy"

describe("proxyCatalogImage", () => {
  const originalSecret = process.env.TENANT_CONTEXT_SIGNING_SECRET
  const originalBackendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL

  beforeEach(() => {
    process.env.TENANT_CONTEXT_SIGNING_SECRET = "a".repeat(32)
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL = "https://backend.example.test"
  })

  afterEach(() => {
    jest.restoreAllMocks()
    if (originalSecret === undefined) delete process.env.TENANT_CONTEXT_SIGNING_SECRET
    else process.env.TENANT_CONTEXT_SIGNING_SECRET = originalSecret
    if (originalBackendUrl === undefined) delete process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
    else process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL = originalBackendUrl
  })

  it("proxies the image with signed host context and safe response headers", async () => {
    let receivedUrl: URL | undefined
    let receivedHeaders: Record<string, string> | undefined
    jest.spyOn(global, "fetch").mockImplementation(async (input, init) => {
      receivedUrl = input as URL
      receivedHeaders = init?.headers as Record<string, string>
      return new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "content-type": "image/png" },
      })
    })

    const response = await proxyCatalogImage("image-id", "shop.example.test")
    const expectedHeaders = await createTenantForwardingHeaders("shop.example.test")

    expect(receivedUrl?.toString()).toBe(
      "https://backend.example.test/storefront/catalog-images/image-id",
    )
    expect(receivedHeaders).toEqual(expectedHeaders)
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/png")
    expect(response.headers.get("x-content-type-options")).toBe("nosniff")
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([1, 2, 3])
  })

  it("rejects unsupported image content types", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue(new Response("unsafe", {
      status: 200,
      headers: { "content-type": "text/html" },
    }))

    const response = await proxyCatalogImage("image-id", "shop.example.test")

    expect(response.status).toBe(502)
    expect(await response.text()).toBe("")
  })
})
