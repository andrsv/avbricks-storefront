import { createHash } from "node:crypto"
import { expect, jest, test } from "@jest/globals"

let TenantService:
  | {
      prototype: object
    }
  | undefined
let resolveTenantFromHost:
  | ((
      host: string | undefined,
      platformDomain: string,
      getByDomain: (domain: string) => Promise<unknown>,
    ) => Promise<unknown>)
  | undefined

try {
  TenantService = require("../service").default
} catch (error) {
  if (
    !(error instanceof Error) ||
    !("code" in error) ||
    error.code !== "MODULE_NOT_FOUND"
  ) {
    throw error
  }
}

try {
  resolveTenantFromHost =
    require("../../../api/utils/tenant-context").resolveTenantFromHost
} catch (error) {
  if (
    !(error instanceof Error) ||
    !("code" in error) ||
    error.code !== "MODULE_NOT_FOUND"
  ) {
    throw error
  }
}

function createService(overrides: object) {
  expect(TenantService).toBeDefined()
  return Object.assign(Object.create(TenantService!.prototype), {
    baseRepository_: {
      transaction: async (callback: (manager: object) => Promise<unknown>) =>
        callback({
          getConnection: () => ({
            execute: async () => [],
          }),
        }),
    },
    ...overrides,
  })
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

test("resolvesActiveTenantDomain", async () => {
  const tenant = {
    id: "tenant_1",
    slug: "alpha",
    domain: "alpha.example.test",
    status: "active",
  }
  const service = createService({
    listTenants: jest
      .fn<() => Promise<Array<typeof tenant>>>()
      .mockResolvedValue([tenant]),
  })

  await expect(service.getByDomain(tenant.domain)).resolves.toEqual(tenant)
  expect(service.listTenants).toHaveBeenCalledWith({
    domain: tenant.domain,
    status: "active",
  })
})

test("rejectsUnknownOrMissingDomain", async () => {
  expect(resolveTenantFromHost).toBeDefined()
  const getByDomain = jest
    .fn<(domain: string) => Promise<null>>()
    .mockResolvedValue(null)

  await expect(
    resolveTenantFromHost!("missing.example.test", "example.test", getByDomain),
  ).rejects.toThrow()
  await expect(
    resolveTenantFromHost!(undefined, "example.test", getByDomain),
  ).rejects.toThrow()
  await expect(
    resolveTenantFromHost!("attacker.test", "example.test", getByDomain),
  ).rejects.toThrow()
  expect(getByDomain).toHaveBeenCalledTimes(1)
  expect(getByDomain).toHaveBeenCalledWith("missing.example.test")
})

test("requiresMatchingMembershipAndRole", async () => {
  const membership = {
    id: "membership_1",
    tenant_id: "tenant_a",
    seller_id: "seller_1",
    role: "owner",
    status: "active",
  }
  const service = createService({
    listTenantMemberships: jest
      .fn<
        (filters: {
          tenant_id: string
          seller_id: string
          status: string
        }) => Array<typeof membership>
      >()
      .mockImplementation((filters) => {
        if (
          filters.tenant_id === membership.tenant_id &&
          filters.seller_id === membership.seller_id &&
          filters.status === "active"
        ) {
          return [membership]
        }

        return []
      }),
  })

  await expect(
    service.assertMembership("seller_1", "tenant_a", ["owner"]),
  ).resolves.toEqual(membership)
  await expect(
    service.assertMembership("seller_1", "tenant_b", ["owner"]),
  ).rejects.toThrow()
  await expect(
    service.assertMembership("seller_1", "tenant_a", ["staff"]),
  ).rejects.toThrow()
})

test("rejectsExpiredOrReusedInvitation", async () => {
  const invitations = [
    {
      id: "invitation_expired",
      tenant_id: "tenant_1",
      email: "seller@example.test",
      role: "staff",
      token_hash: hashToken("expired-token"),
      expires_at: new Date("2020-01-01T00:00:00.000Z"),
      accepted_at: null,
    },
    {
      id: "invitation_used",
      tenant_id: "tenant_1",
      email: "seller@example.test",
      role: "staff",
      token_hash: hashToken("used-token"),
      expires_at: new Date("2099-01-01T00:00:00.000Z"),
      accepted_at: new Date("2026-11-30T00:00:00.000Z"),
    },
  ]
  const service = createService({
    retrieveTenantInvitation: jest
      .fn<() => Promise<(typeof invitations)[number]>>()
      .mockResolvedValueOnce(invitations[0])
      .mockResolvedValueOnce(invitations[1]),
    createTenantMemberships: jest.fn(),
  })

  await expect(
    service.acceptInvitation({
      invitationId: invitations[0].id,
      tenantId: "tenant_1",
      token: "expired-token",
      sellerId: "seller_1",
      email: "seller@example.test",
    }),
  ).rejects.toThrow()
  await expect(
    service.acceptInvitation({
      invitationId: invitations[1].id,
      tenantId: "tenant_1",
      token: "used-token",
      sellerId: "seller_1",
      email: "seller@example.test",
    }),
  ).rejects.toThrow()
  expect(service.createTenantMemberships).not.toHaveBeenCalled()
})

test("ignoresInvitationRoleElevation", async () => {
  const invitation = {
    id: "invitation_1",
    tenant_id: "tenant_1",
    email: "seller@example.test",
    role: "staff",
    token_hash: hashToken("valid-token"),
    expires_at: new Date("2099-01-01T00:00:00.000Z"),
    accepted_at: null,
  }
  const createTenantMemberships = jest
    .fn<
      (membership: {
        tenant_id: string
        seller_id: string
        role: string
        status: string
      }) => Promise<{
        tenant_id: string
        seller_id: string
        role: string
        status: string
      }>
    >()
    .mockImplementation(async (membership) => membership)
  const service = createService({
    retrieveTenantInvitation: jest
      .fn<() => Promise<typeof invitation>>()
      .mockResolvedValue(invitation),
    listTenantMemberships: jest
      .fn<() => Promise<never[]>>()
      .mockResolvedValue([]),
    createTenantMemberships,
    updateTenantInvitations: jest
      .fn<() => Promise<void>>()
      .mockResolvedValue(undefined),
  })

  await service.acceptInvitation({
    invitationId: invitation.id,
    tenantId: "tenant_1",
    token: "valid-token",
    sellerId: "seller_1",
    email: "seller@example.test",
    role: "owner",
  })

  expect(createTenantMemberships).toHaveBeenCalledWith(
    expect.objectContaining({
      tenant_id: "tenant_1",
      seller_id: "seller_1",
      role: "staff",
      status: "active",
    }),
    expect.anything(),
  )
})
