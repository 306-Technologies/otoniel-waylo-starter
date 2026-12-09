import { SectionRow } from "@medusajs/dashboard/components"
import { Container, Heading } from "@medusajs/ui"
import type { ReactNode } from "react"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { Link } from "react-router-dom"
import { guideFor } from "../platforms"
import { useImportSettingsOptions } from "../queries"
import type { Import } from "../types"
import { DownloadTemplateButton } from "./download-template-button"
import { PlatformGuideSteps } from "./platform-guide"

const linkClass = "txt-small text-ui-fg-interactive hover:text-ui-fg-interactive-hover break-all"

// Admin pages open in the dashboard; the image address is the old store, so it opens in a new tab.
const SettingLink = ({ to, external, children }: { to: string; external?: boolean; children: ReactNode }) =>
  external ? (
    <a href={to} target="_blank" rel="noreferrer" className={linkClass}>
      {children}
    </a>
  ) : (
    <Link to={to} className={linkClass}>
      {children}
    </Link>
  )

export const ImportDetailsSection = ({ importRecord }: { importRecord: Import }) => {
  const { data: options } = useImportSettingsOptions()
  const channel = options?.salesChannels.find(({ id }) => id === importRecord.sales_channel_id)
  const location = options?.stockLocations.find(({ id }) => id === importRecord.stock_location_id)

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">Settings</Heading>
      </div>
      <SectionRow title="From" value={guideFor(importRecord.platform).label} />
      <SectionRow
        title="Prices in"
        value={<SettingLink to="/settings/store">{importRecord.currency_code.toUpperCase()}</SettingLink>}
      />
      <SectionRow
        title="Sales channel"
        value={
          <SettingLink to={`/settings/sales-channels/${importRecord.sales_channel_id}`}>
            {channel?.name ?? importRecord.sales_channel_id}
          </SettingLink>
        }
      />
      <SectionRow
        title="Stock location"
        value={
          importRecord.stock_location_id ? (
            <SettingLink to={`/settings/locations/${importRecord.stock_location_id}`}>
              {location?.name ?? importRecord.stock_location_id}
            </SettingLink>
          ) : (
            "Stock not imported"
          )
        }
      />
      <SectionRow
        title="Image address"
        value={
          importRecord.image_base_url ? (
            <SettingLink to={importRecord.image_base_url} external>
              {importRecord.image_base_url}
            </SettingLink>
          ) : (
            "-"
          )
        }
      />
      <SectionRow title="Columns in file" value={String(importRecord.columns.length)} />
      <SectionRow title="Started" value={importRecord.confirmed_at ? formatDateAndTime(importRecord.confirmed_at) : "-"} />
    </Container>
  )
}

export const ImportGuideSection = ({ importRecord }: { importRecord: Import }) => (
  <Container className="divide-y p-0">
    <div className="flex items-center justify-between px-6 py-4">
      <Heading level="h2">Exporting from {guideFor(importRecord.platform).label}</Heading>
      {importRecord.platform === "waylo" && <DownloadTemplateButton />}
    </div>
    <div className="px-6 py-4">
      <PlatformGuideSteps guide={guideFor(importRecord.platform)} />
    </div>
  </Container>
)
