import { useParams } from "react-router-dom"
import { AssignSalesRepModal } from "../../../../../features/company-sales-reps/components/assign-sales-rep-modal"

const AssignSalesRepPage = () => {
  const { id = "" } = useParams()
  return <AssignSalesRepModal companyId={id} />
}

export default AssignSalesRepPage
