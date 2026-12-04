import { NextRequest, NextResponse } from "next/server"

import { listProducts } from "@lib/data/products"

const MAX_HITS_PER_PAGE = 100

const parseInteger = (value: string | null, fallback: number) => {
  if (value === null) {
    return fallback
  }

  const parsed = Number(value)
  return Number.isInteger(parsed) ? parsed : null
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const countryCode = searchParams.get("countryCode")?.trim()
  const query = searchParams.get("q") ?? ""
  const limit = parseInteger(searchParams.get("limit"), 12)
  const offset = parseInteger(searchParams.get("offset"), 0)

  if (
    !countryCode ||
    limit === null ||
    limit < 1 ||
    limit > MAX_HITS_PER_PAGE ||
    offset === null ||
    offset < 0
  ) {
    return NextResponse.json(
      { error: "A country code, valid limit, and non-negative offset are required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    )
  }

  const {
    response: { products, count },
  } = await listProducts({
    countryCode,
    queryParams: { q: query, limit, offset },
  })

  return NextResponse.json(
    {
      products: products.map(({ id, title, handle, thumbnail }) => ({
        id,
        title,
        handle,
        thumbnail,
      })),
      count,
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}
