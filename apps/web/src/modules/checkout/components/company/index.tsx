import { Card } from "@waylo-commerce/ui/components/card"
import { Heading } from "@waylo-commerce/ui/components/heading"
import CompanyForm from "@/modules/checkout/components/company-form"
import Divider from "@/modules/common/components/divider"
import { B2BCart } from "@/types"
const Company = ({ cart }: { cart: B2BCart }) => {
  return (
    <Card>
      <div className="flex flex-col gap-y-2">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading level="h2" className="font-display text-xl">
            Company
          </Heading>
        </div>
        <Divider />
        <div className="flex flex-col gap-y-2">
          <form>
            <CompanyForm cart={cart} />
          </form>
        </div>
      </div>
    </Card>
  )
}

export default Company
