import { useParams } from "react-router-dom"
import { AddEmployeeModal } from "../../../../../features/company-employees/components/add-employee-modal"

const AddEmployeePage = () => {
  const { id = "" } = useParams()
  return <AddEmployeeModal companyId={id} />
}

export default AddEmployeePage
