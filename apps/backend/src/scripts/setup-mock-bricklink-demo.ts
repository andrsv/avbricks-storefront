import type { ExecArgs, MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils"
import {
  createUserAccountWorkflow,
} from "@medusajs/medusa/core-flows"
import { MOCK_BRICKLINK_TENANT_SLUG } from "../api/admin/mock-bricklink/config"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService from "../modules/tenant/service"
import createTenantWorkflow from "../workflows/create-tenant"

type AuthService = {
  register: (
    provider: string,
    input: { body: { email: string; password: string } },
  ) => Promise<{
    success: boolean
    error?: string
    authIdentity?: { id: string }
  }>
  authenticate: (
    provider: string,
    input: { body: { email: string; password: string } },
  ) => Promise<{
    success: boolean
    error?: string
    authIdentity?: { id: string }
  }>
}

type Query = {
  graph: (input: Record<string, unknown>) => Promise<{ data: unknown[] }>
}

export default async function setupMockBricklinkDemo({
  container,
}: ExecArgs) {
  const platformDomain = process.env.TENANT_PLATFORM_DOMAIN
  const ownerEmail = process.env.DEMO_ADMIN_EMAIL?.trim().toLowerCase()
  const syncRole = process.env.DEMO_TENANT_SYNC_ROLE ?? "slave"
  if (!platformDomain) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "TENANT_PLATFORM_DOMAIN must be configured",
    )
  }
  if (syncRole !== "master" && syncRole !== "slave") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "DEMO_TENANT_SYNC_ROLE must be either master or slave",
    )
  }

  const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
  const subdomain = process.env.MOCK_BRICKLINK_TENANT_SUBDOMAIN ?? "shop"
  const domain = `${subdomain}.${platformDomain}`.trim().toLowerCase()
  const tenantsBySlug = await tenantService.listTenants({
    slug: MOCK_BRICKLINK_TENANT_SLUG,
  })
  const existingTenant =
    tenantsBySlug[0] ?? (await tenantService.getByDomain(domain))
  if (existingTenant) {
    if (
      existingTenant.sync_role !== syncRole ||
      existingTenant.status !== "active"
    ) {
      await tenantService.updateTenants({
        id: existingTenant.id,
        sync_role: syncRole,
        status: "active",
      })
    }
  } else {
    await createTenantWorkflow(container).run({
      input: {
        name: process.env.MOCK_BRICKLINK_TENANT_NAME ?? "AV Bricks",
        slug: MOCK_BRICKLINK_TENANT_SLUG,
        domain,
        status: "active",
        sync_role: syncRole,
      },
    })
  }

  if (!ownerEmail || !ownerEmail.includes("@")) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "DEMO_ADMIN_EMAIL must be configured with a valid email address",
    )
  }
  await ensureAdminOwner(container, ownerEmail)
}

async function ensureAdminOwner(
  container: MedusaContainer,
  ownerEmail: string,
) {
  const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
  const existing = await query.graph({
    entity: "user",
    fields: ["id", "email"],
    filters: { email: [ownerEmail] },
  })
  if (existing.data.length) {
    return
  }

  const password = process.env.DEMO_ADMIN_PASSWORD
  if (!password) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "DEMO_ADMIN_PASSWORD is required only when creating the demo Admin owner",
    )
  }
  const authService = container.resolve<AuthService>(Modules.AUTH)
  const credentials = { body: { email: ownerEmail, password } }
  let identity = (await authService.register("emailpass", credentials))
    .authIdentity
  if (!identity) {
    identity = (
      await authService.authenticate("emailpass", credentials)
    ).authIdentity
  }
  if (!identity?.id) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Unable to provision or authenticate the configured demo Admin identity",
    )
  }

  await createUserAccountWorkflow(container).run({
    input: {
      authIdentityId: identity.id,
      userData: {
        email: ownerEmail,
        first_name: process.env.DEMO_ADMIN_FIRST_NAME ?? "Demo",
        last_name: process.env.DEMO_ADMIN_LAST_NAME ?? "Operator",
      },
    },
  })
}
