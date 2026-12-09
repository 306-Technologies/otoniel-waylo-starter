import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Heading, Label, Select, Text, toast } from "@medusajs/ui"
import { useEffect, useRef, useState } from "react"
import type { Employee } from "../../company-employees/types"
import { useStartCompanyOrder } from "../mutations"
import { useRegions } from "../queries"

export const StartOrderDrawer = ({
  companyId,
  employee,
}: {
  companyId: string
  employee: Employee
}) => {
  const { handleSuccess } = useRouteModal()
  const { data, isLoading, isError, refetch } = useRegions()
  const start = useStartCompanyOrder(companyId)
  const regions = data?.regions ?? []
  const [regionId, setRegionId] = useState<string>("")
  const buyer = employee.customer
  const buyerName =
    [buyer?.first_name, buyer?.last_name].filter(Boolean).join(" ") ||
    buyer?.email ||
    "this buyer"

  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const save = async () => {
    try {
      const { draft_order } = await start.mutateAsync({
        customer_id: employee.customer_id,
        region_id: regionId,
      })
      // The drawer may have been closed while the order was being created.
      if (mounted.current) {
        toast.success("Draft order created")
        handleSuccess(`/draft-orders/${draft_order.id}`)
      } else {
        toast.success("Draft order created. Find it under Draft orders.")
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't create the order")
    }
  }

  return (
    <>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>Create order</Heading>
        </RouteDrawer.Title>
        <RouteDrawer.Description asChild>
          <Text size="small" className="text-ui-fg-subtle">
            Start a draft order for {buyerName}.
          </Text>
        </RouteDrawer.Description>
      </RouteDrawer.Header>
      <RouteDrawer.Body className="flex flex-col gap-y-2">
        <Label htmlFor="order-region" size="small" weight="plus">
          Region
        </Label>
        {isError && (
          <div className="flex items-center gap-x-2">
            <Text size="small" className="text-ui-fg-error">
              Couldn't load regions.
            </Text>
            <Button size="small" variant="transparent" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        )}
        {!isLoading && !isError && !regions.length && (
          <Text size="small" className="text-ui-fg-subtle">
            No regions. Add one in Settings first.
          </Text>
        )}
        <Select
          value={regionId}
          onValueChange={setRegionId}
          disabled={isLoading || isError || !regions.length}
        >
          <Select.Trigger id="order-region">
            <Select.Value placeholder="Choose a region" />
          </Select.Trigger>
          <Select.Content>
            {regions.map((region) => (
              <Select.Item key={region.id} value={region.id}>
                {`${region.name} (${region.currency_code.toUpperCase()})`}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteDrawer.Close asChild>
            <Button size="small" variant="secondary" disabled={start.isPending}>
              Cancel
            </Button>
          </RouteDrawer.Close>
          <Button
            size="small"
            onClick={save}
            disabled={!regionId || !buyer}
            isLoading={start.isPending}
          >
            Create order
          </Button>
        </div>
      </RouteDrawer.Footer>
    </>
  )
}
