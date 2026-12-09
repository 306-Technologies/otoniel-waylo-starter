import { LayoutComposer } from "@medusajs/dashboard/components";
import { useParams } from "react-router-dom";
import type { LoaderFunctionArgs } from "react-router-dom";
import { targetsApi } from "../../../../../features/tax-rules/api";
import { taxRegionLabel } from "../../../../../features/tax-rules/types";
import type { TaxRegionSummary } from "../../../../../features/tax-rules/types";
import { TaxRulesSection } from "../../../../../features/tax-rules/components/tax-rules-section";

const TaxRulesPage = () => {
  const { id = "" } = useParams();
  return (
    <LayoutComposer
      widgetsZonePrefix="tax_rules.list"
      preferredLayoutId="core:single-column"
      sections={{
        main: (
          <LayoutComposer.Entry id="TaxRulesSection">
            <TaxRulesSection taxRegionId={id} />
          </LayoutComposer.Entry>
        ),
      }}
    />
  );
};

export const loader = async ({ params }: LoaderFunctionArgs): Promise<TaxRegionSummary> => {
  if (!params.id) {
    throw new Error("Tax region ID is missing");
  }
  return targetsApi.taxRegion(params.id);
};

export const handle = {
  breadcrumb: ({ data }: { data?: TaxRegionSummary }) =>
    data ? `Tax rules · ${taxRegionLabel(data)}` : "Tax rules",
};

export default TaxRulesPage;
