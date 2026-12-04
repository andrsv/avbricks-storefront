import { NextResponse } from "next/server"

export function GET() {
  return NextResponse.json(
    { error: "Payment returns are disabled for this storefront" },
    { status: 410, headers: { "Cache-Control": "no-store" } }
  )
}
