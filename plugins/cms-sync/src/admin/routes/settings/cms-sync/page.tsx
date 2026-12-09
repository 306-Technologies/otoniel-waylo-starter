import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { ArrowPath } from "@medusajs/icons"
import { CmsSyncItemsSection } from "../../../features/cms-sync/components/cms-sync-items-section"
import { CmsSyncStatusSection } from "../../../features/cms-sync/components/cms-sync-status-section"

// Widgets can be added to this page in the `cms_sync.list` zone.
const CmsSyncPage = () => (
  <LayoutComposer
    widgetsZonePrefix="cms_sync.list"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <>
          <LayoutComposer.Entry id="CmsSyncStatusSection">
            <CmsSyncStatusSection />
          </LayoutComposer.Entry>
          <LayoutComposer.Entry id="CmsSyncRecordsSection">
            <CmsSyncItemsSection />
          </LayoutComposer.Entry>
        </>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "CMS sync",
  icon: ArrowPath,
})

export const handle = {
  breadcrumb: () => "CMS sync",
}

export default CmsSyncPage
