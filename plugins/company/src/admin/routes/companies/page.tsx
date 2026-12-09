import { defineRouteConfig } from "@medusajs/admin-sdk";
import { LayoutComposer } from "@medusajs/dashboard/components";
import { BuildingStorefront } from "@medusajs/icons";
import { CompaniesTable } from "../../features/companies/components/companies-table";

// Widgets can be added to this page in the `company.list` zone.
const CompaniesPage = () => (
  <LayoutComposer
    widgetsZonePrefix="company.list"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <LayoutComposer.Entry id="CompaniesTable">
          <CompaniesTable />
        </LayoutComposer.Entry>
      ),
    }}
  />
);

export const config = defineRouteConfig({
  label: "Companies",
  icon: BuildingStorefront,
});

export const handle = {
  breadcrumb: () => "Companies",
};

export default CompaniesPage;
