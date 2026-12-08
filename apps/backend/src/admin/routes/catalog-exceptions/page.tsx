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
import type { CatalogExceptionRecord } from "./view-model"
import { toCatalogExceptionViewModel } from "./view-model"

const QUERY_KEY = ["catalog-import-exceptions"]
const sdk = new Medusa({
  baseUrl: __BACKEND_URL__ ?? "/",
  auth: {
    type: __AUTH_TYPE__ ?? "session",
    jwtTokenStorageKey: __JWT_TOKEN_STORAGE_KEY__ ?? "medusa_auth_token",
  },
})

type ExceptionResponse = {
  catalog_exceptions: CatalogExceptionRecord[]
}

type ReviewResponse = {
  catalog_exception: CatalogExceptionRecord
}

async function adminFetch<T>(
  path: string,
  init?: {
    method?: "GET" | "PATCH"
    body?: Record<string, string>
  },
): Promise<T> {
  return sdk.client.fetch<T>(path, init)
}

const CatalogExceptionsPage = () => {
  const queryClient = useQueryClient()
  const exceptionsQuery = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => adminFetch<ExceptionResponse>("/admin/catalog-exceptions"),
  })
  const reviewMutation = useMutation({
    mutationFn: ({
      exceptionId,
      action,
    }: {
      exceptionId: string
      action: "reject" | "resolve"
    }) =>
      adminFetch<ReviewResponse>(
        `/admin/catalog-exceptions/${encodeURIComponent(exceptionId)}`,
        {
          method: "PATCH",
          body: { action },
        },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
  })

  const exceptions = exceptionsQuery.data?.catalog_exceptions ?? []

  return (
    <Container className="flex flex-col gap-6">
      <div>
        <Heading level="h1">Catalog exceptions</Heading>
        <Text className="text-ui-fg-subtle">
          Review metadata rows held by local catalog imports. Resolve only after
          correcting the source and successfully re-importing the validated
          row.
        </Text>
      </div>

      {exceptionsQuery.isPending && (
        <Text role="status">Loading held catalog exceptions…</Text>
      )}
      {exceptionsQuery.isError && (
        <Text role="alert">
          {exceptionsQuery.error instanceof Error
            ? exceptionsQuery.error.message
            : "Unable to load catalog exceptions."}
        </Text>
      )}
      {reviewMutation.isError && (
        <Text role="alert">
          {reviewMutation.error instanceof Error
            ? reviewMutation.error.message
            : "Unable to record the review action."}
        </Text>
      )}
      {!exceptionsQuery.isPending &&
        !exceptionsQuery.isError &&
        exceptions.length === 0 && (
          <Text>No held catalog exceptions need review.</Text>
        )}

      {exceptions.length > 0 && (
        <ul
          aria-label="Held catalog exceptions"
          className="flex flex-col gap-3"
          data-testid="catalog-exception-list"
        >
          {exceptions.map((exception) => {
            const viewModel = toCatalogExceptionViewModel(exception)
            const isReviewing =
              reviewMutation.isPending &&
              reviewMutation.variables?.exceptionId === viewModel.id

            return (
              <li key={viewModel.id}>
                <Container className="flex flex-col gap-4">
                  <details>
                    <summary
                      className="cursor-pointer"
                      data-testid="catalog-exception-summary"
                    >
                      <span className="mr-2">{viewModel.title}</span>
                      <Badge color="orange">{viewModel.status}</Badge>
                    </summary>
                    <section
                      aria-label={`Details for ${viewModel.title}`}
                      className="mt-4 flex flex-col gap-3"
                    >
                      <dl className="grid gap-2">
                        <div>
                          <dt className="font-medium">Source file</dt>
                          <dd>{viewModel.sourceFile}</dd>
                        </div>
                        <div>
                          <dt className="font-medium">Source row</dt>
                          <dd>{viewModel.sourceRow}</dd>
                        </div>
                        <div>
                          <dt className="font-medium">Source key</dt>
                          <dd>{viewModel.sourceKey}</dd>
                        </div>
                        <div>
                          <dt className="font-medium">Source version</dt>
                          <dd>{viewModel.sourceVersion}</dd>
                        </div>
                        <div>
                          <dt className="font-medium">Validation reason</dt>
                          <dd>{viewModel.validationReason}</dd>
                        </div>
                      </dl>
                      <div className="flex flex-wrap gap-2">
                        {viewModel.availableActions.includes("reject") && (
                          <Button
                            data-testid="catalog-exception-reject-button"
                            disabled={reviewMutation.isPending}
                            isLoading={isReviewing}
                            onClick={() =>
                              reviewMutation.mutate({
                                exceptionId: viewModel.id,
                                action: "reject",
                              })
                            }
                            type="button"
                            variant="secondary"
                          >
                            Reject
                          </Button>
                        )}
                        {viewModel.availableActions.includes("resolve") && (
                          <Button
                            data-testid="catalog-exception-resolve-button"
                            disabled={reviewMutation.isPending}
                            isLoading={isReviewing}
                            onClick={() =>
                              reviewMutation.mutate({
                                exceptionId: viewModel.id,
                                action: "resolve",
                              })
                            }
                            type="button"
                          >
                            Resolve after re-import
                          </Button>
                        )}
                      </div>
                    </section>
                  </details>
                </Container>
              </li>
            )
          })}
        </ul>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Catalog exceptions",
})

export default CatalogExceptionsPage
