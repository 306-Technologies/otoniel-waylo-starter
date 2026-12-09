import { ActionMenu, NoRecords } from "@medusajs/dashboard/components";
import {
  AddressCard,
  AddressCardList,
  PageHeader,
} from "@waylo-commerce/admin-ui";
import { PencilSquare, Plus, Trash } from "@medusajs/icons";
import { Container, Text, toast, usePrompt } from "@medusajs/ui";
import { useState } from "react";
import { useDeleteCompanyAddress } from "../mutations";
import { useCompanyAddresses } from "../queries";
import type { CompanyAddress } from "../types";
import { AddressDrawer } from "./address-drawer";

export const AddressesSection = ({ companyId }: { companyId: string }) => {
  const { data, isLoading, isError } = useCompanyAddresses(companyId);
  const remove = useDeleteCompanyAddress(companyId);
  const prompt = usePrompt();
  const [drawer, setDrawer] = useState<{
    open: boolean;
    address?: CompanyAddress;
  }>({ open: false });

  const deleteAddress = async (address: CompanyAddress) => {
    const confirmed = await prompt({
      title: "Delete this address?",
      description: address.is_default
        ? `The company will have no default ${address.type} address until you set another one.`
        : "This can't be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
    });

    if (!confirmed) {
      return;
    }

    try {
      await remove.mutateAsync(address.id);
      toast.success("Address deleted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't delete the address",
      );
    }
  };

  const addresses = data?.addresses ?? [];

  return (
    <Container className="gap-0 p-0">
      <PageHeader
        size="small"
        title="Addresses"
        actions={
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <Plus />,
                    label: "Add address",
                    to: "addresses/create",
                  },
                ],
              },
            ]}
          />
        }
      />
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load addresses.
        </Text>
      )}
      {!isLoading && !isError && !addresses.length && (
        <NoRecords
          title="No addresses"
          message="There are no addresses to display."
        />
      )}
      {addresses.length > 0 && (
        <AddressCardList>
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              label={address.type === "billing" ? "Billing" : "Shipping"}
              isDefault={address.is_default}
              actions={
                <ActionMenu
                  groups={[
                    {
                      actions: [
                        {
                          icon: <PencilSquare />,
                          label: "Edit",
                          onClick: () => setDrawer({ open: true, address }),
                        },
                        {
                          icon: <Trash />,
                          label: "Delete",
                          onClick: () => deleteAddress(address),
                        },
                      ],
                    },
                  ]}
                />
              }
            />
          ))}
        </AddressCardList>
      )}
      <AddressDrawer
        companyId={companyId}
        address={drawer.address}
        open={drawer.open}
        onOpenChange={(open) => setDrawer((prev) => ({ ...prev, open }))}
      />
    </Container>
  );
};
