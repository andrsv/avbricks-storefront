import { describe, expect, it } from "@jest/globals"
import { filterTenantProducts } from "../tenant-products"

const products = [
  {
    id: "prod_1",
    title: "Red brick",
    handle: "red-brick",
    description: "Red 2x4 brick",
    status: "published",
    tenant_link: { tenant_id: "tenant_1" },
    collection_id: "collection_1",
    categories: [{ id: "category_1" }],
    variants: [{ id: "variant_1", options: [{ value: "red" }] }],
  },
  {
    id: "prod_2",
    title: "Blue brick",
    handle: "blue-brick",
    description: "Blue 2x4 brick",
    status: "published",
    tenant_link: { tenant_id: "tenant_2" },
    variants: [{ id: "variant_2" }],
  },
  {
    id: "prod_3",
    title: "Draft brick",
    handle: "draft-brick",
    status: "draft",
    tenant_link: { tenant_id: "tenant_1" },
    variants: [{ id: "variant_3" }],
  },
]

describe("filterTenantProducts", () => {
  it("returns only published products linked to the requested tenant", () => {
    expect(filterTenantProducts(products, "tenant_1")).toEqual([products[0]])
  })

  it("filters by product and variant IDs without exposing other tenants", () => {
    expect(filterTenantProducts(products, "tenant_1", { ids: ["prod_1"] })).toEqual([products[0]])
    expect(filterTenantProducts(products, "tenant_1", { variantIds: ["variant_2"] })).toEqual([])
  })

  it("filters by collection, category, and variant option values", () => {
    expect(filterTenantProducts(products, "tenant_1", {
      collectionIds: ["collection_1"],
      categoryIds: ["category_1"],
      optionValues: ["red"],
    })).toEqual([products[0]])
    expect(filterTenantProducts(products, "tenant_1", { categoryIds: ["category_2"] })).toEqual([])
  })

  it("searches title, handle, and description case-insensitively", () => {
    expect(filterTenantProducts(products, "tenant_1", { query: "2X4" })).toEqual([products[0]])
  })
})
