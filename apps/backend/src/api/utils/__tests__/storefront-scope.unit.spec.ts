import { expect, test } from "@jest/globals"
import {
  assertPaymentsDisabled,
  assertTenantCart,
  getTenantForwardedHost,
  signTenantHost,
} from "../storefront-security"
import { resolveTenantFromHost } from "../tenant-context"

const tenant = {
  id: "tenant_alpha",
  slug: "alpha",
  domain: "alpha.example.test",
}

test("resolvesMappedHost", async () => {
  await expect(
    resolveTenantFromHost(tenant.domain, "example.test", async (domain) =>
      domain === tenant.domain ? tenant : null
    )
  ).resolves.toEqual(tenant)
})

test("rejectsUnknownOrMalformedHost", async () => {
  const lookup = async () => tenant
  await expect(
    resolveTenantFromHost("unknown.example.test", "example.test", lookup)
  ).rejects.toThrow()
  await expect(
    resolveTenantFromHost("alpha.example.test/path", "example.test", lookup)
  ).rejects.toThrow()
})

test("ignoresClientTenantOverride", () => {
  const secret = "unit-test-tenant-secret-at-least-32-chars"
  const headers = {
    "x-storefront-host": tenant.domain,
    "x-storefront-signature": signTenantHost(tenant.domain, secret),
    "x-tenant-id": "tenant_other",
  }

  expect(getTenantForwardedHost(headers, secret)).toBe(tenant.domain)
})

test("rejectsUnsignedTenantHost", () => {
  expect(() =>
    getTenantForwardedHost({ host: tenant.domain }, "unit-test-tenant-secret-at-least-32-chars")
  ).toThrow()
})

test("rejectsCrossTenantCartLines", () => {
  expect(() =>
    assertTenantCart(
      { metadata: { tenant_id: "tenant_alpha" } },
      "tenant_other"
    )
  ).toThrow()
  expect(() =>
    assertTenantCart(
      { metadata: { tenant_id: "tenant_alpha" } },
      "tenant_alpha"
    )
  ).not.toThrow()
})

test("rejectsPaymentWhileProviderIsUnselected", () => {
  expect(assertPaymentsDisabled).toThrow()
})
