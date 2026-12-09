import { LayoutComposer } from "@medusajs/dashboard/components";
import { Container, Text } from "@medusajs/ui";
import { type LoaderFunctionArgs, useParams } from "react-router-dom";
import { importsApi } from "../../../features/imports/api";
import {
  ImportDetailsSection,
  ImportGuideSection,
} from "../../../features/imports/components/import-details-section";
import { ImportMappingSection } from "../../../features/imports/components/import-mapping-section";
import { ImportProductsSection } from "../../../features/imports/components/import-products-section";
import { ImportSummarySection } from "../../../features/imports/components/import-summary-section";
import { useImport } from "../../../features/imports/queries";
import type { ImportResponse } from "../../../features/imports/types";

export const loader = async ({
  params,
}: LoaderFunctionArgs): Promise<ImportResponse> => {
  if (!params.id) {
    throw new Error("Import ID is missing");
  }
  return importsApi.retrieve(params.id);
};

export const handle = {
  breadcrumb: ({ data }: { data?: ImportResponse }) =>
    data?.import.filename,
};

const ImportPage = () => {
  const { id = "" } = useParams();
  const { data, isLoading, isError } = useImport(id);

  if (isLoading) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          Loading…
        </Text>
      </Container>
    );
  }

  if (isError || !data) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-error">
          Couldn't load the import.
        </Text>
      </Container>
    );
  }

  const { import: importRecord } = data;

  return (
    <LayoutComposer
      widgetsZonePrefix="import.details"
      preferredLayoutId="core:two-column"
      data={importRecord}
      sections={{
        main: (
          <>
            <LayoutComposer.Entry id="ImportSummarySection">
              <ImportSummarySection importRecord={importRecord} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="ImportProductsSection">
              <ImportProductsSection importRecord={importRecord} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="ImportMappingSection">
              <ImportMappingSection importRecord={importRecord} />
            </LayoutComposer.Entry>
          </>
        ),
        side: (
          <>
            <LayoutComposer.Entry id="ImportDetailsSection">
              <ImportDetailsSection importRecord={importRecord} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="ImportGuideSection">
              <ImportGuideSection importRecord={importRecord} />
            </LayoutComposer.Entry>
          </>
        ),
      }}
    />
  );
};

export default ImportPage;
