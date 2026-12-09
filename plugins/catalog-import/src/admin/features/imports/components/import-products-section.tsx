import { createDataTableCommandHelper, toast, usePrompt } from "@medusajs/ui"
import { useQueryClient } from "@tanstack/react-query"
import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { useMemo } from "react"
import { useLocation, useSearchParams } from "react-router-dom"
import { useRemoveImportProducts } from "../mutations"
import { useImportProduct } from "../queries"
import { importKeys } from "../query-keys"
import { createImportProductsTableAdapter } from "../tables/import-products-table-adapter"
import { createImportProductFilters } from "../tables/product-filters"
import type { Import, ImportProduct } from "../types"
import { ImportProductDrawer } from "./import-product-drawer"

// The open product is in the URL, so a row click (the table's only row action) opens the drawer.
const PRODUCT_PARAM = "product"

const command = createDataTableCommandHelper()

const hasProducts = (
  data: unknown,
): data is { import_products: ImportProduct[] } =>
  typeof data === "object" && data !== null && "import_products" in data

export const ImportProductsSection = ({
  importRecord,
}: {
  importRecord: Import
}) => {
  const started = ["running", "completed", "canceled", "failed"].includes(
    importRecord.status,
  )
  // Products can only leave the import before it runs.
  const editable = importRecord.status === "previewed"
  const running = importRecord.status === "running"
  const prompt = usePrompt()
  const { mutateAsync: removeProducts } = useRemoveImportProducts(
    importRecord.id,
  )
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()

  const selectedId = searchParams.get(PRODUCT_PARAM)
  const { data: detail } = useImportProduct(
    importRecord.id,
    selectedId,
    running,
  )
  // The clicked row is in a cached page, so the drawer opens at once; the file's data fills in when it arrives.
  const cachedRow = selectedId
    ? queryClient
        .getQueriesData({
          queryKey: importKeys.products(importRecord.id),
        })
        .flatMap(([, data]) =>
          hasProducts(data) ? data.import_products : [],
        )
        .find((product) => product.id === selectedId)
    : undefined
  const selected = cachedRow ?? detail?.import_product ?? null

  const filters = useMemo(() => createImportProductFilters(started), [started])
  const commands = useMemo(
    () => [
      command.command({
        label: "Remove",
        shortcut: "r",
        action: async (selection) => {
          const ids = Object.keys(selection).filter((id) => selection[id])
          const count =
            ids.length === 1
              ? "1 product"
              : `${ids.length.toLocaleString()} products`
          const confirmed = await prompt({
            title: `Remove ${count} from the import?`,
            description:
              "They won't be imported. Changing the mapping brings them back.",
            confirmText: "Remove",
            cancelText: "Cancel",
          })
          if (!confirmed) {
            return
          }
          try {
            const { removed } = await removeProducts(ids)
            toast.success(
              removed.length === 1
                ? "Product removed"
                : `${removed.length} products removed`,
            )
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : "Couldn't remove the products",
            )
          }
        },
      }),
    ],
    [prompt, removeProducts],
  )

  const adapter = useMemo(
    () =>
      createImportProductsTableAdapter({
        importRecord,
        started,
        editable,
        filters,
        commands,
        getRowHref: (product) => {
          const params = new URLSearchParams(location.search)
          params.set(PRODUCT_PARAM, product.id)
          return `${location.pathname}?${params.toString()}`
        },
      }),
    [
      importRecord,
      started,
      editable,
      filters,
      commands,
      location.pathname,
      location.search,
    ],
  )

  const closeDrawer = () =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete(PRODUCT_PARAM)
        return next
      },
      { replace: true },
    )

  return (
    <>
      <ConfigurableDataTable
        adapter={adapter}
        heading="Products"
        subHeading={
          started
            ? "What happened to each product."
            : "What will happen to each product."
        }
        layout="auto"
      />
      <ImportProductDrawer
        importRecord={importRecord}
        product={selected}
        started={started}
        onClose={closeDrawer}
      />
    </>
  )
}
