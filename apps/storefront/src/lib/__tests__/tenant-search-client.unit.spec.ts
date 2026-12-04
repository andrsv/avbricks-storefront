import { afterEach, describe, expect, it, jest } from "@jest/globals"
import { PRODUCT_INDEX_NAME, searchClient } from "../search-client"

describe("tenant search client", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window")

  afterEach(() => {
    jest.restoreAllMocks()
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", originalWindow)
    } else {
      Reflect.deleteProperty(globalThis, "window")
    }
  })

  it("queries the same-origin tenant search route and maps catalog products", async () => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { location: { pathname: "/dk/search" } },
    })
    jest.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          products: [
            { id: "prod_1", title: "Wooden wheel", handle: "wooden-wheel", thumbnail: "/wheel.jpg" },
          ],
          count: 1,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    )

    const response = await searchClient.search([
      {
        indexName: PRODUCT_INDEX_NAME,
        params: { query: "wooden wheel", hitsPerPage: 12, page: 0 },
      },
    ])

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/api/storefront/search?countryCode=dk&q=wooden+wheel&limit=12&offset=0",
      { cache: "no-store" },
    )
    expect(response.results[0].hits).toEqual([
      {
        objectID: "prod_1",
        __position: 1,
        title: "Wooden wheel",
        handle: "wooden-wheel",
        thumbnail: "/wheel.jpg",
      },
    ])
    expect(response.results[0].nbHits).toBe(1)
    expect(response.results[0].nbPages).toBe(1)
  })

  it("surfaces tenant search request failures", async () => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { location: { pathname: "/dk/search" } },
    })
    jest.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Tenant catalog unavailable" }), { status: 503 }),
    )

    await expect(
      searchClient.search([
        { indexName: PRODUCT_INDEX_NAME, params: { query: "wheel", hitsPerPage: 12, page: 0 } },
      ]),
    ).rejects.toThrow("Tenant search failed (503)")
  })
})
