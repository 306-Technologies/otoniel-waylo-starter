import { NoRecords } from "@medusajs/dashboard/components";
import { Container, StatusBadge, Table, Text } from "@medusajs/ui";
import { PageHeader } from "@waylo-commerce/admin-ui";
import { formatDateAndTime } from "@waylo-commerce/utils";
import { Link, useNavigate } from "react-router-dom";
import { isForbidden, money } from "../format";
import { useCompanyCreditBalance } from "../queries";

export const OutstandingInvoicesSection = ({
  companyId,
}: {
  companyId: string;
}) => {
  const { data, isLoading, isError, error } =
    useCompanyCreditBalance(companyId);
  const balance = data?.credit_balance ?? null;
  const navigate = useNavigate();

  // Staff without net terms access, and companies without net terms, have
  // nothing to see here.
  if (isLoading || (isError && isForbidden(error)) || (data && !balance)) {
    return null;
  }

  const invoices = balance?.invoices ?? [];

  return (
    <Container className="divide-y p-0 overflow-hidden">
      <PageHeader size="small" title="Outstanding invoices" />
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load invoices.
        </Text>
      )}
      {balance && !invoices.length && (
        <NoRecords
          title="No outstanding invoices"
          message="There are no outstanding invoices to display."
        />
      )}
      {invoices.length > 0 && (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Order</Table.HeaderCell>
              <Table.HeaderCell>Placed</Table.HeaderCell>
              <Table.HeaderCell>Due</Table.HeaderCell>
              <Table.HeaderCell>Status</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Total</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Owed</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {invoices.map((invoice) => (
              <Table.Row
                key={invoice.order_id}
                className="cursor-pointer"
                onClick={() => navigate(`/orders/${invoice.order_id}`)}
              >
                <Table.Cell>
                  {/* A real link, so the order opens from the keyboard and in a new tab. */}
                  <Link
                    to={`/orders/${invoice.order_id}`}
                    onClick={(event) => event.stopPropagation()}
                    className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
                  >
                    #{invoice.display_id}
                  </Link>
                </Table.Cell>
                <Table.Cell>{formatDateAndTime(invoice.placed_at)}</Table.Cell>
                <Table.Cell>{formatDateAndTime(invoice.due_at)}</Table.Cell>
                <Table.Cell>
                  <StatusBadge color={invoice.overdue ? "red" : "orange"}>
                    {invoice.overdue ? "Overdue" : "Unpaid"}
                  </StatusBadge>
                </Table.Cell>
                <Table.Cell className="text-right">
                  {money(invoice.total, invoice.currency_code)}
                </Table.Cell>
                <Table.Cell className="text-right">
                  {money(invoice.outstanding, invoice.currency_code)}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </Container>
  );
};
