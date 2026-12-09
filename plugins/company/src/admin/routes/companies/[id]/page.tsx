import { LayoutComposer } from "@medusajs/dashboard/components";
import { Container, Text } from "@medusajs/ui";
import { useParams } from "react-router-dom";
import { CompanyGeneralSection } from "../../../features/companies/components/company-general-section";
import { CompanySettingsSection } from "../../../features/companies/components/company-settings-section";
import { companiesApi } from "../../../features/companies/api";
import { useCompany } from "../../../features/companies/queries";
import { AddressesSection } from "../../../features/company-addresses/components/addresses-section";
import { CreditSection } from "../../../features/company-credit/components/credit-section";
import { OutstandingInvoicesSection } from "../../../features/company-credit/components/outstanding-invoices-section";
import { EmployeesSection } from "../../../features/company-employees/components/employees-section";
import { SalesRepsSection } from "../../../features/company-sales-reps/components/sales-reps-section";
import type { CompanyResponse } from "../../../features/companies/types";
import type { LoaderFunctionArgs } from "react-router-dom";

export const loader = async ({
  params,
}: LoaderFunctionArgs): Promise<CompanyResponse> => {
  if (!params.id) {
    throw new Error("Company ID is missing");
  }

  return companiesApi.retrieve(params.id);
};

export const handle = {
  breadcrumb: ({ data }: { data?: CompanyResponse }) => data?.company.name,
};

const CompanyPage = () => {
  const { id = "" } = useParams();
  const { data, isLoading, isError } = useCompany(id);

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
          Couldn't load company.
        </Text>
      </Container>
    );
  }

  const { company } = data;

  return (
    <LayoutComposer
      widgetsZonePrefix="company.details"
      preferredLayoutId="core:two-column"
      data={company}
      sections={{
        main: (
          <>
            <LayoutComposer.Entry id="CompanyGeneralSection">
              <CompanyGeneralSection company={company} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="CompanySettingsSection">
              <CompanySettingsSection company={company} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="CompanyEmployeesSection">
              <EmployeesSection companyId={company.id} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="CompanyOutstandingInvoicesSection">
              <OutstandingInvoicesSection companyId={company.id} />
            </LayoutComposer.Entry>
          </>
        ),
        side: (
          <>
            <LayoutComposer.Entry id="CompanyAddressesSection">
              <AddressesSection companyId={company.id} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="CompanySalesRepsSection">
              <SalesRepsSection companyId={company.id} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="CompanyCreditSection">
              <CreditSection companyId={company.id} />
            </LayoutComposer.Entry>
          </>
        ),
      }}
    />
  );
};

export default CompanyPage;
