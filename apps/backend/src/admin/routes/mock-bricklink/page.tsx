import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Container,
  Heading,
  Text,
} from "@medusajs/ui"
import Medusa from "@medusajs/js-sdk"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import type { MockBricklinkReviewRecord } from "./view-model"
import type { MockBricklinkRunRecord } from "./view-model"
import { toMockBricklinkViewModel } from "./view-model"

const QUERY_KEY = ["mock-bricklink-import"]
const RUNS_QUERY_KEY = ["mock-bricklink-import-runs"]
const sdk = new Medusa({
  baseUrl: __BACKEND_URL__ ?? "/",
  auth: {
    type: __AUTH_TYPE__ ?? "session",
    jwtTokenStorageKey: __JWT_TOKEN_STORAGE_KEY__ ?? "medusa_auth_token",
  },
})

type PreviewResponse = {
  items: MockBricklinkReviewRecord[]
  role: "master" | "slave"
  recommendation: {
    remote_update_enabled: false
    store_update_enabled: true
  }
  runs?: MockBricklinkRunRecord[]
}

async function adminFetch<T>(
  path: string,
  init?: {
    method?: "POST"
    body?: Record<string, unknown>
  },
) {
  return sdk.client.fetch<T>(path, init)
}

const MockBricklinkPage = () => {
  const queryClient = useQueryClient()
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const previewQuery = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => adminFetch<PreviewResponse>("/admin/mock-bricklink"),
  })
  const selectionMutation = useMutation({
    mutationFn: (inventoryIds: string[]) =>
      adminFetch("/admin/mock-bricklink/selections", {
        method: "POST",
        body: { inventory_ids: inventoryIds },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
  })
  const confirmMutation = useMutation({
    mutationFn: () =>
      adminFetch("/admin/mock-bricklink", {
        method: "POST",
        body: { action: "confirm" },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      await queryClient.invalidateQueries({ queryKey: RUNS_QUERY_KEY })
    },
    onError: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      await queryClient.invalidateQueries({ queryKey: RUNS_QUERY_KEY })
    },
  })
  const resetMutation = useMutation({
    mutationFn: () =>
      adminFetch("/admin/mock-bricklink/reset", { method: "POST" }),
    onSuccess: async () => {
      setSelectedIds([])
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
  })
  const runsQuery = useQuery({
    queryKey: RUNS_QUERY_KEY,
    queryFn: () =>
      adminFetch<{ runs: MockBricklinkRunRecord[] }>(
        "/admin/mock-bricklink/runs",
      ),
    refetchInterval: confirmMutation.isPending ? 1000 : false,
  })

  useEffect(() => {
    if (previewQuery.data) {
      const currentView = toMockBricklinkViewModel(
        previewQuery.data.items,
        previewQuery.data.role,
        previewQuery.data.runs,
      )
      setSelectedIds(
        currentView.rows
          .filter((item) => item.selected && !item.disabledReason)
          .flatMap((item) => item.inventory_ids),
      )
    }
  }, [previewQuery.data])

  const preview = previewQuery.data
  const view = preview
    ? toMockBricklinkViewModel(
        preview.items,
        preview.role,
        runsQuery.data?.runs ?? preview.runs,
      )
    : null
  const operationError =
    previewQuery.error ??
    runsQuery.error ??
    selectionMutation.error ??
    confirmMutation.error ??
    resetMutation.error

  function changeSelection(inventoryIds: string[], checked: boolean) {
    const nextSelection = checked
      ? [...new Set([...selectedIds, ...inventoryIds])]
      : selectedIds.filter((id) => !inventoryIds.includes(id))
    setSelectedIds(nextSelection)
    selectionMutation.mutate(nextSelection)
  }

  return (
    <Container className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Heading level="h1">Mock BrickLink import</Heading>
        <Text className="text-ui-fg-subtle">
          Review the fixed local fixture. No BrickLink service or credentials
          are used by this proof of concept.
        </Text>
      </header>

      {previewQuery.isPending && <Text role="status">Loading mock inventory…</Text>}
      {operationError && (
        <Text role="alert">
          {operationError instanceof Error
            ? operationError.message
            : "The mock BrickLink operation failed."}
        </Text>
      )}

      {preview && view && (
        <>
          <section aria-label="Store sync role" className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Text>Store role:</Text>
              <Badge color="blue" data-testid="mock-bricklink-role">
                {view.role}
              </Badge>
            </div>
            <Text data-testid="mock-bricklink-recommendation">
              Recommendation: {view.recommendation}
            </Text>
            <div className="flex flex-wrap gap-2">
              <Button
                data-testid="mock-bricklink-confirm-button"
                disabled={
                  selectedIds.length === 0 ||
                  confirmMutation.isPending ||
                  selectionMutation.isPending
                }
                isLoading={confirmMutation.isPending}
                onClick={() => confirmMutation.mutate()}
                type="button"
              >
                Apply selected store updates
              </Button>
              <Button
                data-testid="mock-bricklink-remote-update-button"
                disabled
                type="button"
                variant="secondary"
              >
                Update remote data (disabled)
              </Button>
              <Button
                data-testid="mock-bricklink-reset-button"
                disabled={resetMutation.isPending}
                isLoading={resetMutation.isPending}
                onClick={() => resetMutation.mutate()}
                type="button"
                variant="secondary"
              >
                Reset imported demo data
              </Button>
            </div>
          </section>

          <ul
            aria-label="Mock BrickLink inventory review"
            className="flex flex-col gap-3"
            data-testid="mock-bricklink-review-list"
          >
            {view.rows.map((row) => {
              const isSelected = row.inventory_ids.every((id) =>
                selectedIds.includes(id),
              )
              return (
                <li key={row.inventory_id}>
                  <Container className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        aria-label={`Select inventory ${row.inventory_id}`}
                        checked={isSelected}
                        data-testid="mock-bricklink-item-selection"
                        disabled={!row.canSelect || selectionMutation.isPending}
                        onChange={(event) =>
                          changeSelection(row.inventory_ids, event.target.checked)
                        }
                        type="checkbox"
                      />
                      <div className="flex flex-1 flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Text className="font-medium">
                            Part {row.source.item.no}
                          </Text>
                          <Badge color={row.canSelect ? "green" : "red"}>
                            {row.canSelect ? "Catalog matched" : "Disabled"}
                          </Badge>
                          <Text className="text-ui-fg-subtle">
                            Inventory IDs {row.inventory_ids.join(", ")}
                          </Text>
                        </div>
                        <Text className="text-ui-fg-subtle">
                          Storage positions: {row.positions.length
                            ? row.positions.join(", ")
                            : "Not provided"}
                        </Text>
                        {row.disabledReason && (
                          <Text role="note">{row.disabledReason}</Text>
                        )}
                        <dl className="grid gap-2 md:grid-cols-2">
                          <div>
                            <dt className="font-medium">Source unit price</dt>
                            <dd>{row.source.unit_price}</dd>
                          </div>
                          <div>
                            <dt className="font-medium">Local unit price</dt>
                            <dd>
                              {row.local
                                ? `${row.local.unit_price} ${row.local.currency_code.toUpperCase()}`
                                : "Not imported"}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-medium">Source quantity</dt>
                            <dd>{row.source.quantity}</dd>
                          </div>
                          <div>
                            <dt className="font-medium">Local quantity</dt>
                            <dd>{row.local?.quantity ?? "Not imported"}</dd>
                          </div>
                          <div>
                            <dt className="font-medium">Condition</dt>
                            <dd>{row.source.new_or_used}</dd>
                          </div>
                          <div>
                            <dt className="font-medium">Differences</dt>
                            <dd>
                              {row.differenceFields.length
                                ? row.differenceFields.join(", ")
                                : "No differences"}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </Container>
                </li>
              )
            })}
          </ul>

          <section aria-label="Import attempts" data-testid="mock-bricklink-runs">
            <Heading level="h2">Import attempts</Heading>
            {view.runs.length === 0 ? (
              <Text>No import attempts yet.</Text>
            ) : (
              <ul className="flex flex-col gap-2">
                {view.runs.map((run) => (
                  <li
                    data-testid="mock-bricklink-run"
                    key={run.id}
                  >
                    <Container className="flex flex-col gap-1">
                      <Text>
                        {run.status} — {run.progress} selected groups completed
                      </Text>
                      {run.failure_message && (
                        <Text role="alert">{run.failure_message}</Text>
                      )}
                      {run.rollback_failure_message && (
                        <Text role="alert">
                          Compensation failure: {run.rollback_failure_message}
                        </Text>
                      )}
                    </Container>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Mock BrickLink import",
})

export default MockBricklinkPage
