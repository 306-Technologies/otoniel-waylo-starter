# Changelog — Table Components

All notable changes to table components are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- **TableSort component** — Reusable, URL-driven sorting dropdown for data tables
  - Parses and restores sort state from `?order` URL param on mount (format: `?order=<key>` for ascending, `?order=-<key>` for descending)
  - Two-section dropdown UI: column selector + direction selector (using `@medusajs/ui` DropdownMenu)
  - Maintains current direction when changing columns; maintains current column when changing direction
  - Prevents dropdown close on selection for improved UX
  - Exports: `TableSort` component, `SortKey`, `SortDirection`, `SortState`, `TableSortProps` types
  - No local state — pure URL-driven sorting via `useSearchParams` and `setSearchParams`
  - Built using `@medusajs/ui` DropdownMenu and IconButton following Medusa design system patterns

### Technical Details

- **File structure:**
  - `table-sort/types.ts` — Type definitions for sort state and props
  - `table-sort/table-sort.tsx` — Component implementation
  - `table-sort/index.ts` — Barrel export
- **Dependencies:** `@medusajs/ui`, `@medusajs/icons`, `react-router-dom`
- **TypeScript:** Full type safety, no `any` or `@ts-ignore`
