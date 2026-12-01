import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto"
import type {
  AuthIdentityDTO,
  AuthIdentityProviderService,
  AuthenticationInput,
  AuthenticationResponse,
  Logger,
  ProviderIdentityDTO,
} from "@medusajs/framework/types"
import {
  MedusaError,
  ModuleProvider,
  Modules,
  AbstractAuthModuleProvider,
} from "@medusajs/framework/utils"

type InjectedDependencies = {
  logger: Logger
}

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, key) => {
      if (error) {
        reject(error)
        return
      }
      resolve(key)
    })
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isNotFound(error: unknown) {
  return (
    error instanceof MedusaError && error.type === MedusaError.Types.NOT_FOUND
  )
}

export class SellerEmailPassAuthService extends AbstractAuthModuleProvider {
  static identifier = "seller-emailpass"
  static DISPLAY_NAME = "Seller Email/Password Authentication"

  protected logger_: Logger

  constructor(
    { logger }: InjectedDependencies,
    _options: Record<string, unknown>,
  ) {
    // @ts-ignore
    super(...arguments)
    this.logger_ = logger
  }

  async register(
    data: AuthenticationInput,
    authIdentityService: AuthIdentityProviderService,
  ): Promise<AuthenticationResponse> {
    const credentials = getCredentials(data.body)
    if (!credentials) {
      return { success: false, error: "Email and password are required" }
    }

    try {
      const identity = await authIdentityService.retrieve({
        entity_id: credentials.email,
      })
      const providerIdentity = this.getProviderIdentity(identity)
      if (
        providerIdentity &&
        (await this.passwordMatches(credentials.password, providerIdentity))
      ) {
        return {
          success: true,
          authIdentity: this.sanitizeIdentity(identity),
        }
      }

      return { success: false, error: "Identity with email already exists" }
    } catch (error) {
      if (!isNotFound(error)) {
        this.logger_.error(
          `Seller registration failed: ${error instanceof Error ? error.message : String(error)}`,
        )
        return { success: false, error: "Seller registration failed" }
      }
    }

    try {
      const authIdentity = await authIdentityService.create({
        entity_id: credentials.email,
        provider_metadata: {
          password_hash: await this.hashPassword(credentials.password),
        },
        user_metadata: {
          email: credentials.email,
        },
      })

      return {
        success: true,
        authIdentity: this.sanitizeIdentity(authIdentity),
      }
    } catch (error) {
      this.logger_.error(
        `Seller registration failed: ${error instanceof Error ? error.message : String(error)}`,
      )
      return { success: false, error: "Seller registration failed" }
    }
  }

  async authenticate(
    data: AuthenticationInput,
    authIdentityService: AuthIdentityProviderService,
  ): Promise<AuthenticationResponse> {
    const credentials = getCredentials(data.body)
    if (!credentials) {
      return { success: false, error: "Email and password are required" }
    }

    try {
      const identity = await authIdentityService.retrieve({
        entity_id: credentials.email,
      })
      const providerIdentity = this.getProviderIdentity(identity)
      if (
        !providerIdentity ||
        !(await this.passwordMatches(credentials.password, providerIdentity))
      ) {
        return { success: false, error: "Invalid email or password" }
      }

      return {
        success: true,
        authIdentity: this.sanitizeIdentity(identity),
      }
    } catch (error) {
      if (!isNotFound(error)) {
        this.logger_.error(
          `Seller authentication failed: ${error instanceof Error ? error.message : String(error)}`,
        )
      }
      return { success: false, error: "Invalid email or password" }
    }
  }

  async update(
    data: Record<string, unknown>,
    authIdentityService: AuthIdentityProviderService,
  ): Promise<AuthenticationResponse> {
    const entityId = data.entity_id
    const password = data.password
    if (typeof entityId !== "string" || typeof password !== "string") {
      return { success: false, error: "Email and password are required" }
    }

    try {
      const identity = await authIdentityService.retrieve({
        entity_id: entityId,
      })
      const providerIdentity = this.getProviderIdentity(identity)
      if (!providerIdentity) {
        return { success: false, error: "Seller identity was not found" }
      }

      const authIdentity = await authIdentityService.update(entityId, {
        provider_metadata: {
          ...(providerIdentity.provider_metadata ?? {}),
          password_hash: await this.hashPassword(password),
          password_updated_at: new Date().toISOString(),
        },
      })

      return {
        success: true,
        authIdentity: this.sanitizeIdentity(authIdentity),
      }
    } catch (error) {
      this.logger_.error(
        `Seller credential update failed: ${error instanceof Error ? error.message : String(error)}`,
      )
      return { success: false, error: "Seller credential update failed" }
    }
  }

  getCredentialsUpdatedAt(providerIdentity: ProviderIdentityDTO): Date | null {
    const updatedAt = providerIdentity.provider_metadata?.password_updated_at
    if (typeof updatedAt !== "string") {
      return null
    }

    const date = new Date(updatedAt)
    return Number.isNaN(date.getTime()) ? null : date
  }

  private async hashPassword(password: string) {
    const salt = randomBytes(16)
    const derivedKey = await deriveKey(password, salt)
    return `${salt.toString("base64")}:${derivedKey.toString("base64")}`
  }

  private async passwordMatches(
    password: string,
    providerIdentity: ProviderIdentityDTO,
  ) {
    const storedHash = providerIdentity.provider_metadata?.password_hash
    if (typeof storedHash !== "string") {
      return false
    }

    const [saltValue, keyValue] = storedHash.split(":")
    if (!saltValue || !keyValue) {
      return false
    }

    let salt: Buffer
    let expectedKey: Buffer
    try {
      salt = Buffer.from(saltValue, "base64")
      expectedKey = Buffer.from(keyValue, "base64")
    } catch {
      return false
    }
    if (salt.length !== 16 || expectedKey.length !== 64) {
      return false
    }

    const submittedKey = await deriveKey(password, salt)
    return timingSafeEqual(expectedKey, submittedKey)
  }

  private getProviderIdentity(identity: AuthIdentityDTO) {
    return identity.provider_identities?.find(
      (providerIdentity) => providerIdentity.provider === this.provider,
    )
  }

  private sanitizeIdentity(identity: AuthIdentityDTO): AuthIdentityDTO {
    const copy = structuredClone(identity)
    const providerIdentity = this.getProviderIdentity(copy)
    if (providerIdentity?.provider_metadata) {
      delete providerIdentity.provider_metadata.password_hash
    }
    return copy
  }
}

function getCredentials(value: unknown) {
  if (!isRecord(value)) {
    return null
  }
  const { email, password } = value
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 1024
  ) {
    return null
  }

  return {
    email: email.trim().toLowerCase(),
    password,
  }
}

export default ModuleProvider(Modules.AUTH, {
  services: [SellerEmailPassAuthService],
})
