import { describe, expect, it } from "@jest/globals"
import { getStorefrontRequestHost } from "../tenant-context"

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
