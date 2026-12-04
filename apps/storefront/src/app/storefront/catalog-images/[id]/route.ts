import { proxyCatalogImage } from "@lib/catalog-image-proxy"

type CatalogImageRouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(
  request: Request,
  { params }: CatalogImageRouteContext,
) {
  const { id } = await params
  return proxyCatalogImage(id, request.headers.get("host"))
}
