import { toast } from "@medusajs/ui";
import { ConfigurableDataTable } from "@waylo-commerce/admin-ui";
import { useMemo } from "react";
import { useRetryDelivery } from "../mutations";
import { createDeliveriesTableAdapter } from "../tables/deliveries-table-adapter";

export const DeliveriesSection = ({
  automationId,
}: {
  automationId: string;
}) => {
  const { mutateAsync: retryDelivery } = useRetryDelivery(automationId);

  const adapter = useMemo(
    () =>
      createDeliveriesTableAdapter(automationId, async ({ id }) => {
        try {
          const { delivery } = await retryDelivery(id);
          if (delivery.status === "delivered") {
            toast.success("Delivered");
          } else {
            toast.error(delivery.last_error ?? "Retry failed");
          }
        } catch (error) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Couldn't retry delivery",
          );
        }
      }),
    [automationId, retryDelivery],
  );

  return (
    <ConfigurableDataTable
      adapter={adapter}
      layout="auto"
    />
  );
};
