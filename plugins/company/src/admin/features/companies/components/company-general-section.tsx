import { ActionMenu, SectionRow } from "@medusajs/dashboard/components";
import {
  ArrowPath,
  CheckCircle,
  Pause,
  PencilSquare,
  Trash,
} from "@medusajs/icons";
import { Container, Heading, toast, usePrompt } from "@medusajs/ui";
import { Link, useNavigate } from "react-router-dom";
import { useDeleteCompany, useUpdateCompany } from "../mutations";
import type { AdminCompany, CompanyStatus } from "../types";
import { CompanyStatusBadge } from "./company-status-badge";

// Status changes the merchant can make from each status.
const STATUS_ACTIONS: Record<
  CompanyStatus,
  { label: string; to: CompanyStatus; icon: React.ReactNode }[]
> = {
  pending: [{ label: "Approve", to: "active", icon: <CheckCircle /> }],
  active: [{ label: "Suspend", to: "suspended", icon: <Pause /> }],
  suspended: [{ label: "Reactivate", to: "active", icon: <ArrowPath /> }],
};

export const CompanyGeneralSection = ({
  company,
}: {
  company: AdminCompany;
}) => {
  const navigate = useNavigate();
  const prompt = usePrompt();
  const update = useUpdateCompany(company.id);
  const remove = useDeleteCompany(company.id);

  const changeStatus = async (label: string, to: CompanyStatus) => {
    const confirmed = await prompt({
      title: `${label} ${company.name}?`,
      description:
        to === "suspended"
          ? "Its buyers can't place orders or change company details until it's reactivated."
          : "Its buyers can place orders and manage the company.",
      confirmText: label,
      cancelText: "Cancel",
    });

    if (!confirmed) {
      return;
    }

    try {
      await update.mutateAsync({ status: to });
      toast.success("Status updated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't change the status",
      );
    }
  };

  const deleteCompany = async () => {
    const confirmed = await prompt({
      title: `Delete ${company.name}?`,
      description:
        "Its employees are removed and its addresses and customer group are deleted, so price lists and promotions that target the group stop applying.",
      confirmText: "Delete",
      cancelText: "Cancel",
    });

    if (!confirmed) {
      return;
    }

    try {
      await remove.mutateAsync();
      toast.success("Company deleted");
      navigate("/companies", { replace: true });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't delete the company",
      );
    }
  };

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-x-3">
          <Heading>{company.name}</Heading>
          <CompanyStatusBadge status={company.status} />
        </div>
        <ActionMenu
          groups={[
            {
              actions: [
                {
                  icon: <PencilSquare />,
                  label: "Edit",
                  to: "edit-details",
                },
                ...STATUS_ACTIONS[company.status].map((action) => ({
                  icon: action.icon,
                  label: action.label,
                  onClick: () => changeStatus(action.label, action.to),
                })),
              ],
            },
            {
              actions: [
                { icon: <Trash />, label: "Delete", onClick: deleteCompany },
              ],
            },
          ]}
        />
      </div>
      <SectionRow title="Email" value={company.email} />
      <SectionRow title="Phone" value={company.phone} />
      <SectionRow title="Tax ID" value={company.tax_id} />
      <SectionRow
        title="Currency"
        value={company.currency_code.toUpperCase()}
      />
      <SectionRow
        title="Customer group"
        value={
          <Link
            to={`/customer-groups/${company.customer_group_id}`}
            className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
          >
            View group
          </Link>
        }
      />
    </Container>
  );
};
