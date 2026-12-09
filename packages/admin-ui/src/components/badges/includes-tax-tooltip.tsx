import { TaxExclusive, TaxInclusive } from "@medusajs/icons";
import { Tooltip } from "@medusajs/ui";
import { useTranslation } from "react-i18next";

type IncludesTaxTooltipProps = {
  includesTax?: boolean;
};

export const IncludesTaxTooltip = ({
  includesTax,
}: IncludesTaxTooltipProps) => {
  const { t } = useTranslation();

  return (
    <Tooltip
      maxWidth={999}
      content={
        includesTax
          ? "Includes tax in the displayed price"
          : "Does not include tax in the displayed price"
      }
    >
      {includesTax ? (
        <TaxInclusive className="text-ui-fg-muted shrink-0" />
      ) : (
        <TaxExclusive className="text-ui-fg-muted shrink-0" />
      )}
    </Tooltip>
  );
};
