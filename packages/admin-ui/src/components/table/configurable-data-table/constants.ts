export const PAGE_SIZE_OPTIONS = [20, 50, 100, 150] as const

export const DEFAULT_PAGE_SIZE = 20

export const SEARCH_DEBOUNCE_MS = 600

/** Id of the configurable table container; overrides hide every other table. */
export const CONFIGURABLE_TABLE_ID = "custom-table"

/**
 * Copy matching the Medusa dashboard's English strings. Kept here rather than
 * resolved through i18n because plugin bundles do not share the dashboard's
 * i18next instance.
 */
export const TABLE_LABELS = {
  search: "Search",
  sort: "Sort",
  filter: "Filter",
  columns: "Columns",
  toggleAll: "Toggle all",
  searchColumns: "Search columns",
  noColumns: "No matching columns",
  clear: "Clear",
  clearAll: "Clear all",
  pageSize: "Page size",
  items: "Items",
  views: "Views",
  refresh: "Refresh",
  pagination: {
    of: "of",
    results: "results",
    pages: "pages",
    prev: "Prev",
    next: "Next",
  },
  saveDropdown: {
    save: "Save",
    saveAsNew: "Save as new view",
    updateDefaultForEveryone: "Update default for everyone",
    updateView: "Update view",
  },
  prompts: {
    updateDefault: {
      title: "Update default view",
      description:
        "This will update the default view for all users. Are you sure?",
      confirmText: "Update for everyone",
      cancelText: "Cancel",
    },
    updateView: {
      title: "Update view",
      description: (name: string) =>
        `Are you sure you want to update "${name}"?`,
      confirmText: "Update",
      cancelText: "Cancel",
    },
    deleteView: {
      title: "Delete view",
      description: (name: string) =>
        `Are you sure you want to delete "${name}"? This action cannot be undone.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    },
    resetDefault: {
      title: "Reset system default",
      description:
        "This will delete the saved system default and revert to the original code-level defaults. All users will be affected. Are you sure?",
      confirmText: "Reset",
      cancelText: "Cancel",
    },
  },
  toasts: {
    created: "View created",
    updated: "View updated",
    deleted: "View deleted successfully",
    createFailed: "Failed to create view",
    updateFailed: "Failed to update view",
    deleteFailed: "Failed to delete view",
    activeFailed: "Failed to update active view",
  },
  emptyState: "There are no records to show",
  loadFailed: (entityName?: string) =>
    `${entityName ?? "Records"} couldn't be loaded`,
  loadFailedMessage: "Refresh to try again.",
} as const
