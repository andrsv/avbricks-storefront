import {
  ContainerRegistrationKeys,
  loadEnv,
  defineConfig,
  Modules,
} from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
      authMethodsPerActor: {
        customer: ["emailpass"],
        user: ["emailpass"],
        seller: ["seller-emailpass"],
      },
    },
  },
  modules: [
    {
      resolve: "@medusajs/medusa/auth",
      dependencies: [Modules.CACHE, ContainerRegistrationKeys.LOGGER],
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/auth-emailpass",
            id: "emailpass",
          },
          {
            resolve: "./src/modules/tenant/auth/seller-emailpass",
            id: "seller-emailpass",
          },
        ],
      },
    },
    {
      resolve: "./src/modules/tenant",
    },
    {
      resolve: "./src/modules/catalog",
    },
    {
      resolve: "./src/modules/mock-bricklink",
    },
  ],
})
