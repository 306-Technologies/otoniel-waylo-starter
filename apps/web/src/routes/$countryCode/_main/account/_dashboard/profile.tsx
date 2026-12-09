import { retrieveCustomer } from "@/lib/data/customer"
import { STORE_NAME } from "@/lib/brand"
import { retrieveSpending } from "@/lib/data/companies"
import { FEATURES } from "@/lib/features"
import { AccountColumns } from "@/modules/account/components/account-card"
import AccountSpinner from "@/modules/account/components/account-spinner"
import ProfileCard from "@/modules/account/components/profile-card"
import SecurityCard from "@/modules/account/components/security-card"
import SpendingCard from "@/modules/account/components/spending-card"
import { createFileRoute, notFound } from "@tanstack/react-router"
import type { FC } from "react"

const ProfileSubtitle: FC = () => <>Your sign-in and contact details</>

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/profile"
)({
  staticData: {
    accountHeader: {
      title: "Profile",
      Subtitle: ProfileSubtitle,
      ownCards: true,
    },
  },
  loader: async () => {
    const customer = await retrieveCustomer()

    if (!customer) {
      throw notFound()
    }

    const spending =
      FEATURES.spendingLimits && customer.employee
        ? await retrieveSpending(customer.employee.company.currency_code)
        : null

    return { customer, spending }
  },
  head: () => ({
    meta: [
      { title: "Profile" },
      {
        name: "description",
        content: `View and edit your ${STORE_NAME} profile.`,
      },
    ],
  }),
  pendingComponent: AccountSpinner,
  component: Profile,
})

/** Figma "Account page · Workshop · Profile". */
function Profile() {
  const { customer, spending } = Route.useLoaderData()

  return (
    <div data-testid="profile-page-wrapper">
      <AccountColumns
        main={
          <>
            <ProfileCard customer={customer} />
            <SecurityCard />
          </>
        }
        side={spending && <SpendingCard spending={spending} />}
      />
    </div>
  )
}
