export type CatalogExceptionRecord = {
  id: string
  source_file: string
  source_row: number
  source_key: string
  source_version: string
  validation_reason: string
  status: "held" | "rejected" | "resolved"
}

export type CatalogExceptionViewModel = {
  id: string
  title: string
  sourceFile: string
  sourceRow: number
  sourceKey: string
  sourceVersion: string
  validationReason: string
  status: CatalogExceptionRecord["status"]
  availableActions: Array<"reject" | "resolve">
}

export function toCatalogExceptionViewModel(
  exception: CatalogExceptionRecord,
): CatalogExceptionViewModel {
  return {
    id: exception.id,
    title: `${exception.source_key} — ${exception.source_file} row ${exception.source_row}`,
    sourceFile: exception.source_file,
    sourceRow: exception.source_row,
    sourceKey: exception.source_key,
    sourceVersion: exception.source_version,
    validationReason: exception.validation_reason,
    status: exception.status,
    availableActions:
      exception.status === "held" ? ["reject", "resolve"] : [],
  }
}
