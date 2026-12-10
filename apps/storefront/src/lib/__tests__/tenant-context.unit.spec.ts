import { describe, expect, it } from "@jest/globals"
import {
  getLocalTenantRedirectUrl,
  getStorefrontRequestHost,
} from "../tenant-context"

describe("getStorefrontRequestHost", () => {
  it("uses the actual Host header instead of a client-supplied tenant header", () => {
    const headers = new Headers({
      host: "shop.example.test",
      "x-storefront-host": "other.example.test",
      "x-forwarded-host": "forged.example.test",
    })

    expect(getStorefrontRequestHost(headers)).toBe("shop.example.test")
  })

  it("rejects requests without a Host header", () => {
    expect(() => getStorefrontRequestHost(new Headers())).toThrow(
      "A storefront host is required for tenant-scoped requests",
    )
  })
})

describe("getLocalTenantRedirectUrl", () => {
  it("redirects bare localhost to the default local tenant and preserves the URL", () => {
    const redirect = getLocalTenantRedirectUrl(
      new URL("http://localhost:8000/products?q=brick"),
      "localhost:8000",
      true,
    )

    expect(redirect?.toString()).toBe(
      "http://shop.localhost:8000/products?q=brick",
    )
  })

  it("does not redirect tenant hosts or production requests", () => {
    expect(
      getLocalTenantRedirectUrl(
        new URL("http://shop.localhost:8000/"),
        "shop.localhost:8000",
        true,
      ),
    ).toBeUndefined()
    expect(
      getLocalTenantRedirectUrl(
        new URL("http://localhost:8000/"),
        "localhost:8000",
        false,
      ),
    ).toBeUndefined()
  })

  it("ignores invalid host headers", () => {
    expect(
      getLocalTenantRedirectUrl(
        new URL("http://localhost:8000/"),
        "localhost/path",
        true,
      ),
    ).toBeUndefined()
  })
})
