import { PencilSquare } from "@medusajs/icons";
import { ActionMenu, SectionRow } from "@medusajs/dashboard/components";
import { Badge, Container, Heading, Text } from "@medusajs/ui";
import { CONFIGURABLE_ROLES, permissionLabel } from "../settings-labels";
import type { AdminCompany } from "../types";

export const CompanySettingsSection = ({
  company,
}: {
  company: AdminCompany;
}) => {
  const override = company.settings_override;
  const defaultRole = CONFIGURABLE_ROLES.find(
    (role) => role.value === override?.["company.default_role"],
  )?.label;

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="max-w-[85%]">
          <Heading level="h2">Settings</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Override the store defaults for this company.
          </Text>
        </div>
        <ActionMenu
          groups={[
            {
              actions: [
                {
                  icon: <PencilSquare />,
                  label: "Edit",
                  to: "edit",
                },
              ],
            },
          ]}
        />
      </div>
      <SectionRow
        title="Role for new employees"
        value={defaultRole ?? "Store default"}
      />
      {CONFIGURABLE_ROLES.map((role) => {
        const list = override?.["company.role_permissions"]?.[role.value];
        return (
          <SectionRow
            key={role.value}
            title={`${role.label} permissions`}
            value={
              list === undefined
                ? "Store default"
                : list.length
                  ? list.map((permission) => (
                      <Badge
                        key={permission}
                        size="2xsmall"
                        className="whitespace-nowrap"
                      >
                        {permissionLabel(permission)}
                      </Badge>
                    ))
                  : "None"
            }
          />
        );
      })}
    </Container>
  );
};
