import { Card } from "@waylo-commerce/ui/components/card"
import { Text } from "@waylo-commerce/ui/components/text"
import { toast } from "@waylo-commerce/ui/components/toaster"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import { QueryCompany } from "@/types"
const InviteEmployeeCard = ({ company }: { company: QueryCompany }) => {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="grid small:grid-cols-4 grid-cols-2 gap-4 p-4 border-b border-border">
        <div className="flex flex-col gap-y-2">
          <Text className="font-medium text-foreground">Name</Text>
          <Input name="first_name" label="First name" />
        </div>
        <div className="flex flex-col gap-y-2 justify-end">
          <Input name="last_name" label="Last name" />
        </div>
        <div className="flex flex-col col-span-2 gap-y-2">
          <Text className="font-medium text-foreground">Email</Text>
          <Input name="email" label="Enter an email" />
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 bg-background p-4">
        <Button variant="primary" onClick={() => toast.info("Not implemented")}>
          Send Invite
        </Button>
      </div>
    </Card>
  )
}

export default InviteEmployeeCard
