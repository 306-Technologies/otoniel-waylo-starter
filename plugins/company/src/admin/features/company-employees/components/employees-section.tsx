import { ActionMenu, NoRecords } from "@medusajs/dashboard/components";
import { PageHeader, PersonCell, personName } from "@waylo-commerce/admin-ui";
import {
  CurrencyDollar,
  EllipsisHorizontal,
  Plus,
  ShoppingCart,
  Trash,
} from "@medusajs/icons";
import {
  Badge,
  Container,
  DropdownMenu,
  IconButton,
  Label,
  Switch,
  Table,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useIsCompanySalesRep } from "../../company-sales-reps/queries";
import { useRemoveEmployee, useUpdateEmployeeRole } from "../mutations";
import { useCompanyEmployees } from "../queries";
import { ROLES, roleLabel } from "../roles";
import { periodLabel } from "../schemas/spending-limit-form.schema";
import type { CompanyRole, Employee } from "../types";

function spendingLimits(employee: Employee) {
  if (!employee.spending_limits.length) {
    return "No limit";
  }
  return employee.spending_limits
    .map(
      (limit) =>
        `${new Intl.NumberFormat(undefined, {
          style: "currency",
          currency: limit.currency_code,
        }).format(limit.amount)} (${periodLabel(limit.period).toLowerCase()})`,
    )
    .join(", ");
}


export const EmployeesSection = ({ companyId }: { companyId: string }) => {
  const [showRemoved, setShowRemoved] = useState(false);
  const { data, isLoading, isError } = useCompanyEmployees(
    companyId,
    showRemoved,
  );
  const updateRole = useUpdateEmployeeRole(companyId);
  const remove = useRemoveEmployee(companyId);
  const prompt = usePrompt();
  const navigate = useNavigate();
  const isSalesRep = useIsCompanySalesRep(companyId);

  const changeRole = async (employee: Employee, role: CompanyRole) => {
    try {
      await updateRole.mutateAsync({ id: employee.id, role });
      toast.success("Role updated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't change the role",
      );
    }
  };

  const removeEmployee = async (employee: Employee) => {
    const confirmed = await prompt({
      title: `Remove ${personName(employee.customer)}?`,
      description:
        "They leave the company's customer group, so its prices stop applying to them.",
      confirmText: "Remove",
      cancelText: "Cancel",
    });

    if (!confirmed) {
      return;
    }

    try {
      await remove.mutateAsync(employee.id);
      toast.success("Employee removed");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't remove the employee",
      );
    }
  };

  const employees = data?.employees ?? [];

  return (
    <Container className="divide-y p-0 overflow-hidden">
      <PageHeader
        size="small"
        title="Employees"
        actions={
          <div className="flex items-center gap-x-4">
            <div className="flex items-center gap-x-2">
              <Switch
                id="show-removed"
                checked={showRemoved}
                onCheckedChange={setShowRemoved}
              />
              <Label htmlFor="show-removed" size="small">
                Show removed
              </Label>
            </div>
            <ActionMenu
              groups={[
                {
                  actions: [
                    {
                      icon: <Plus />,
                      label: "Add employee",
                      to: "employees/create",
                    },
                  ],
                },
              ]}
            />
          </div>
        }
      />
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load employees.
        </Text>
      )}
      {!isLoading && !isError && !employees.length && (
        <NoRecords
          title="No employees"
          message="There are no employees to display."
        />
      )}
      {employees.length > 0 && (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Name</Table.HeaderCell>
              <Table.HeaderCell>Email</Table.HeaderCell>
              <Table.HeaderCell>Role</Table.HeaderCell>
              <Table.HeaderCell>Spending limit</Table.HeaderCell>
              <Table.HeaderCell />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {employees.map((employee) => {
              const removed = employee.status === "removed";
              return (
                <Table.Row key={employee.id}>
                  <Table.Cell>
                    <PersonCell
                      person={employee.customer}
                      to={`/customers/${employee.customer_id}`}
                    />
                  </Table.Cell>
                  <Table.Cell>{employee.customer?.email ?? "-"}</Table.Cell>
                  <Table.Cell>
                    <div className="flex items-center gap-x-2">
                      <Badge size="2xsmall">{roleLabel(employee.role)}</Badge>
                      {removed && (
                        <Badge size="2xsmall" color="grey">
                          Removed
                        </Badge>
                      )}
                    </div>
                  </Table.Cell>
                  <Table.Cell>{spendingLimits(employee)}</Table.Cell>
                  <Table.Cell className="text-right">
                    {!removed && (
                      <DropdownMenu>
                        <DropdownMenu.Trigger asChild>
                          <IconButton
                            size="small"
                            variant="transparent"
                            aria-label={`Actions for ${personName(employee.customer)}`}
                          >
                            <EllipsisHorizontal />
                          </IconButton>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Content align="end">
                          <DropdownMenu.Label>Change role</DropdownMenu.Label>
                          {ROLES.filter(
                            (role) => role.value !== employee.role,
                          ).map((role) => (
                            <DropdownMenu.Item
                              key={role.value}
                              onClick={() => changeRole(employee, role.value)}
                            >
                              {role.label}
                            </DropdownMenu.Item>
                          ))}
                          <DropdownMenu.Separator />
                          {isSalesRep && employee.status === "active" && (
                            <DropdownMenu.Item
                              className="gap-x-2"
                              onClick={() =>
                                navigate(`employees/${employee.id}/order`)
                              }
                            >
                              <ShoppingCart className="text-ui-fg-subtle" />
                              Create order
                            </DropdownMenu.Item>
                          )}
                          <DropdownMenu.Item
                            className="gap-x-2"
                            onClick={() =>
                              navigate(
                                `employees/${employee.id}/spending-limits`,
                              )
                            }
                          >
                            <CurrencyDollar className="text-ui-fg-subtle" />
                            Spending limits
                          </DropdownMenu.Item>
                          <DropdownMenu.Item
                            className="gap-x-2"
                            onClick={() => removeEmployee(employee)}
                          >
                            <Trash className="text-ui-fg-subtle" />
                            Remove
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu>
                    )}
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table>
      )}
    </Container>
  );
};
