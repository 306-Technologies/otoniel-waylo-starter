import { Text } from "@waylo-commerce/ui/components/text"
import { B2BCart } from "@/types"
// The backend links a company member's cart to their company when the cart is
// created, so there is no choice to make here.
const CompanyForm = ({ cart }: { cart: B2BCart }) => {
  if (!cart?.company) {
    return null
  }

  return (
    <Text
      className="text-sm text-muted-foreground"
      data-testid="company-form-company"
    >
      Ordering on behalf of {cart.company.name}
    </Text>
  )
}

export default CompanyForm
