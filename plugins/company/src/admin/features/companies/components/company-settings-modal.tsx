import type {
  CompanyPermission,
  ConfigurableCompanyRole,
} from "@waylo-commerce/types";
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components";
import {
  Button,
  Checkbox,
  Heading,
  Label,
  Select,
  Switch,
  Text,
  toast,
} from "@medusajs/ui";
import { useState } from "react";
import { useUpdateCompany } from "../mutations";
import { CONFIGURABLE_ROLES, PERMISSIONS } from "../settings-labels";
import type { AdminCompany, CompanySettingsOverride } from "../types";

const TENANT_DEFAULT = "tenant_default";

type RoleOverrides = Partial<
  Record<ConfigurableCompanyRole, CompanyPermission[]>
>;

export const CompanySettingsModal = ({
  company,
}: {
  company: AdminCompany;
}) => {
  const { handleSuccess } = useRouteModal();
  const { mutateAsync, isPending } = useUpdateCompany(company.id);
  const [defaultRole, setDefaultRole] = useState<string>(
    company.settings_override?.["company.default_role"] ?? TENANT_DEFAULT,
  );
  const [roles, setRoles] = useState<RoleOverrides>(() => ({
    ...(company.settings_override?.["company.role_permissions"] ?? {}),
  }));

  const toggleOverride = (role: ConfigurableCompanyRole, on: boolean) =>
    setRoles((prev) => {
      const next = { ...prev };
      if (on) {
        next[role] = [];
      } else {
        delete next[role];
      }
      return next;
    });

  const togglePermission = (
    role: ConfigurableCompanyRole,
    permission: CompanyPermission,
    on: boolean,
  ) =>
    setRoles((prev) => {
      const list = prev[role] ?? [];
      return {
        ...prev,
        [role]: on
          ? [...list, permission]
          : list.filter((p) => p !== permission),
      };
    });

  const save = async () => {
    const override: CompanySettingsOverride = {
      ...(company.settings_override ?? {}),
    };
    delete override["company.default_role"];
    delete override["company.role_permissions"];

    const role = CONFIGURABLE_ROLES.find((r) => r.value === defaultRole)?.value;
    if (role) {
      override["company.default_role"] = role;
    }
    if (Object.keys(roles).length) {
      override["company.role_permissions"] = roles;
    }

    try {
      await mutateAsync({
        settings_override: Object.keys(override).length ? override : null,
      });
      toast.success("Settings saved");
      handleSuccess();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't save the settings",
      );
    }
  };

  return (
    <>
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto px-6 py-16">
        <div className="flex w-full max-w-[560px] flex-col gap-y-8">
          <div>
            <RouteFocusModal.Title asChild>
              <Heading level="h1">Company settings</Heading>
            </RouteFocusModal.Title>
            <RouteFocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                Override the store defaults for this company.
              </Text>
            </RouteFocusModal.Description>
          </div>
          <div className="flex flex-col gap-y-2">
            <Label htmlFor="default_role" size="small" weight="plus">
              Role for new employees
            </Label>
            <Select value={defaultRole} onValueChange={setDefaultRole}>
              <Select.Trigger id="default_role">
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                <Select.Item value={TENANT_DEFAULT}>Store default</Select.Item>
                {CONFIGURABLE_ROLES.map((role) => (
                  <Select.Item key={role.value} value={role.value}>
                    {role.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
          <div className="flex flex-col gap-y-6">
            <div>
              <Text size="small" className="text-ui-fg-subtle">
                Owners always have every permission.
              </Text>
            </div>
            {CONFIGURABLE_ROLES.map((role) => {
              const list = roles[role.value];
              return (
                <div
                  key={role.value}
                  className="flex flex-col border rounded-lg overflow-hidden  shadow-sm"
                >
                  <div className="flex items-center justify-between  px-3 py-2 bg-ui-bg-subtle">
                    <Label htmlFor={`override-${role.value}`} size="small">
                      {role.label}
                    </Label>
                    <div className="flex items-center gap-x-2">
                      <Text size="small" className="text-ui-fg-subtle">
                        Override
                      </Text>
                      <Switch
                        id={`override-${role.value}`}
                        checked={Boolean(list)}
                        onCheckedChange={(on) => toggleOverride(role.value, on)}
                      />
                    </div>
                  </div>
                  {list && (
                    <div className="flex flex-col gap-y-2 px-3 py-3 border-t">
                      {PERMISSIONS.map((permission) => {
                        const id = `${role.value}-${permission.value}`;
                        return (
                          <div key={id} className="flex items-center gap-x-2">
                            <Checkbox
                              id={id}
                              checked={list.includes(permission.value)}
                              onCheckedChange={(checked) =>
                                togglePermission(
                                  role.value,
                                  permission.value,
                                  checked === true,
                                )
                              }
                            />
                            <Label htmlFor={id} size="small">
                              {permission.label}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteFocusModal.Close asChild>
            <Button size="small" variant="secondary">
              Cancel
            </Button>
          </RouteFocusModal.Close>
          <Button size="small" onClick={save} isLoading={isPending}>
            Save
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </>
  );
};
