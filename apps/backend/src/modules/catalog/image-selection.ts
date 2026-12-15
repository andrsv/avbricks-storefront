type CatalogImageAsset = {
  id: string
  part_number: string
  rebrickable_color_id?: number | null
  commercial_use: boolean
  attribution?: string | null
}

type CatalogPart = {
  id: string
  part_number: string
  name: string
  source_import_id: string
}

type CatalogColor = {
  rebrickable_id: number
}

export type CatalogImageService = {
  listCatalogParts(filters: { part_number: string[] }): Promise<CatalogPart[]>
  listCatalogColors(filters: { id: string[] }): Promise<CatalogColor[]>
  listCatalogImageAssets(filters: {
    part_number: string[]
  }): Promise<CatalogImageAsset[]>
}

export function selectCatalogImageAsset<T extends CatalogImageAsset>(
  assets: T[],
  rebrickableColorId?: number | null,
): T | undefined {
  const eligible = assets.filter(
    (asset) => asset.commercial_use && Boolean(asset.attribution?.trim()),
  )

  if (typeof rebrickableColorId === "number") {
    const colorImage = eligible.find(
      (asset) => asset.rebrickable_color_id === rebrickableColorId,
    )
    if (colorImage) {
      return colorImage
    }
  }

  return eligible.find((asset) => asset.rebrickable_color_id == null)
}

export async function resolveProductCatalogImage(
  catalog: CatalogImageService,
  metadata: Record<string, unknown> | undefined,
) {
  const partNumber = metadata?.catalog_part_number
  const catalogColorId = metadata?.catalog_color_id
  const [catalogParts, catalogColors] = await Promise.all([
    typeof partNumber === "string"
      ? catalog.listCatalogParts({ part_number: [partNumber] })
      : [],
    typeof catalogColorId === "string"
      ? catalog.listCatalogColors({ id: [catalogColorId] })
      : [],
  ])
  const catalogPart = catalogParts[0]
  const assets = catalogPart
    ? await catalog.listCatalogImageAssets({
        part_number: [catalogPart.part_number],
      })
    : []

  return {
    catalogPart,
    image: selectCatalogImageAsset(
      assets,
      catalogColors[0]?.rebrickable_id,
    ),
  }
}
