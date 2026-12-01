import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import type { Context } from "@medusajs/framework/types"
import {
  InjectTransactionManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils"
import Tenant from "./models/tenant"
import TenantInvitation from "./models/invitation"
import TenantMembership from "./models/membership"

const INVITATION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000

type MembershipRole = "owner" | "staff"

type AcceptInvitationInput = {
  invitationId: string
  tenantId: string
  token: string
  sellerId: string
  email: string
}

type TenantTransactionManager = {
  getConnection(): {
    execute(query: string, params: unknown[]): Promise<unknown>
  }
}

type TenantTransactionContext = Context<TenantTransactionManager>

class TenantModuleService extends MedusaService({
  Tenant,
  TenantInvitation,
  TenantMembership,
}) {
  async getByDomain(domain: string) {
    const normalizedDomain = domain.trim().toLowerCase()
    if (!normalizedDomain) {
      return null
    }

    const tenants = await this.listTenants({
      domain: normalizedDomain,
      status: "active",
    })

    return tenants[0] ?? null
  }

  async assertMembership(
    sellerId: string,
    tenantId: string,
    roles: MembershipRole[],
  ) {
    const memberships = await this.listTenantMemberships({
      seller_id: sellerId,
      tenant_id: tenantId,
      status: "active",
    })
    const membership = memberships[0]

    if (!membership || !roles.includes(membership.role)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "You do not have the required membership for this tenant",
      )
    }

    return membership
  }

  async createInvitation(
    tenantId: string,
    email: string,
    role: MembershipRole,
  ) {
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "A valid invitation email is required",
      )
    }

    const tenant = await this.retrieveTenant(tenantId)
    if (tenant.status !== "active") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Invitations can only be issued for active tenants",
      )
    }

    const token = randomBytes(32).toString("hex")
    const expiresAt = new Date(Date.now() + INVITATION_LIFETIME_MS)
    const invitation = await this.createTenantInvitations({
      tenant_id: tenantId,
      email: normalizedEmail,
      role,
      token_hash: hashInvitationToken(token),
      expires_at: expiresAt,
    })

    return {
      invitation: {
        id: invitation.id,
        tenant_id: invitation.tenant_id,
        email: invitation.email,
        role: invitation.role,
        expires_at: invitation.expires_at,
      },
      token,
    }
  }

  @InjectTransactionManager()
  async acceptInvitation(
    input: AcceptInvitationInput,
    @MedusaContext() sharedContext: TenantTransactionContext = {},
  ) {
    const { invitationId, tenantId, token, sellerId, email } = input
    if (!invitationId || !tenantId || !token || !sellerId || !email) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Invitation, tenant, seller, email, and token are required",
      )
    }

    const transactionManager = sharedContext.transactionManager
    if (!transactionManager) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "Invitation acceptance requires a database transaction",
      )
    }

    await transactionManager
      .getConnection()
      .execute("SELECT id FROM tenant_invitation WHERE id = ? FOR UPDATE", [
        invitationId,
      ])

    const invitation = await this.retrieveTenantInvitation(
      invitationId,
      {},
      sharedContext,
    )
    const expiration =
      invitation.expires_at instanceof Date
        ? invitation.expires_at.getTime()
        : new Date(String(invitation.expires_at)).getTime()
    if (
      invitation.tenant_id !== tenantId ||
      invitation.accepted_at ||
      !Number.isFinite(expiration) ||
      expiration <= Date.now()
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This invitation is invalid, expired, or already used",
      )
    }

    const storedHash = Buffer.from(invitation.token_hash, "hex")
    const submittedHash = Buffer.from(hashInvitationToken(token), "hex")
    if (
      storedHash.length !== submittedHash.length ||
      !timingSafeEqual(storedHash, submittedHash)
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This invitation is invalid, expired, or already used",
      )
    }

    if (invitation.email !== email.trim().toLowerCase()) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "The authenticated seller does not match this invitation",
      )
    }

    const existingMemberships = await this.listTenantMemberships(
      {
        tenant_id: tenantId,
        seller_id: sellerId,
      },
      {},
      sharedContext,
    )
    if (existingMemberships.length) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This seller already has a membership for the tenant",
      )
    }

    const membership = await this.createTenantMemberships(
      {
        tenant_id: tenantId,
        seller_id: sellerId,
        role: invitation.role,
        status: "active",
      },
      sharedContext,
    )
    await this.updateTenantInvitations(
      {
        id: invitation.id,
        accepted_at: new Date(),
      },
      sharedContext,
    )

    return membership
  }
}

function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export default TenantModuleService
export type { AcceptInvitationInput, MembershipRole }
