import { Plus } from "@medusajs/icons";
import { ConfigurableDataTable } from "@waylo-commerce/admin-ui";
import { automationsTableAdapter } from "../tables/automations-table-adapter";

export const AutomationsSection = () => (
  <ConfigurableDataTable
    adapter={automationsTableAdapter}
    subHeading="Send webhooks, emails and Slack messages when store events happen."
    actions={[{ label: "Create", icon: <Plus />, to: "create" }]}
  />
);
