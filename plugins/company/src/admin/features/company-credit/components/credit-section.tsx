import { ActionMenu, SectionRow } from "@medusajs/dashboard/components"
import { PencilSquare, Trash } from "@medusajs/icons"
import { Container, StatusBadge, Text, toast, usePrompt } from "@medusajs/ui"
import { PageHeader } from "@waylo-commerce/admin-ui"
import { isForbidden, money } from "../format"
import { useRemoveCompanyCredit } from "../mutations"
import { useCompanyCredit, useCompanyCreditBalance } from "../queries"
import { creditStatusLabel } from "../schemas/credit-form.schema"

export const CreditSection = ({ companyId }: { companyId: string }) => {
  const { data, isLoading, isError, error } = useCompanyCredit(companyId)
  const { data: balanceData } = useCompanyCreditBalance(companyId)
  const balance = balanceData?.credit_balance ?? null
  const remove = useRemoveCompanyCredit(companyId)
  const prompt = usePrompt()
  const credit = data?.company_credit ?? null

  const removeCredit = async () => {
    const confirmed = await prompt({
      title: "Remove net terms?",
      description:
        "This company's buyers can no longer pay by invoice.",
      confirmText: "Remove",
      cancelText: "Cancel",
    })

    if (!confirmed) {
      return
    }

    try {
      await remove.mutateAsync()
      toast.success("Net terms removed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove net terms")
    }
  }

  return (
    <Container className="divide-y p-0">
      <PageHeader
        size="small"
        title="Net terms"
        actions={
          isForbidden(error) ? undefined : (
            <ActionMenu
              groups={[
                {
                  actions: [
                    {
                      icon: <PencilSquare />,
                      label: credit ? "Edit" : "Set up net terms",
                      to: "credit",
                    },
                  ],
                },
                ...(credit
                  ? [
                      {
                        actions: [
                          {
                            icon: <Trash />,
                            label: "Remove",
                            onClick: removeCredit,
                          },
                        ],
                      },
                    ]
                  : []),
              ]}
            />
          )
        }
      />
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && isForbidden(error) && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          You don't have access to net terms.
        </Text>
      )}
      {isError && !isForbidden(error) && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load net terms.
        </Text>
      )}
      {!isLoading && !isError && !credit && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          No net terms. Buyers pay at checkout.
        </Text>
      )}
      {credit && credit.credit_limit == null && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Set a credit limit so buyers can pay by invoice.
        </Text>
      )}
      {credit && (
        <>
          <SectionRow
            title="Status"
            value={
              <StatusBadge color={credit.status === "active" ? "green" : "orange"}>
                {creditStatusLabel(credit.status)}
              </StatusBadge>
            }
          />
          <SectionRow
            title="Credit limit"
            value={
              credit.credit_limit == null || credit.currency_code == null
                ? "Not set"
                : money(credit.credit_limit, credit.currency_code)
            }
          />
          <SectionRow title="Terms" value={`Net ${credit.terms_days}`} />
          {balance?.currency_code && (
            <>
              <SectionRow
                title="Open balance"
                value={money(balance.open_balance, balance.currency_code)}
              />
              <SectionRow
                title="Credit left"
                value={
                  balance.credit_left === null
                    ? "No limit set"
                    : money(balance.credit_left, balance.currency_code)
                }
              />
            </>
          )}
        </>
      )}
    </Container>
  )
}
