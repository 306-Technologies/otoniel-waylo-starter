import { ActionMenu, NoRecords } from "@medusajs/dashboard/components"
import { PencilSquare, Plus, Trash } from "@medusajs/icons"
import { Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { useDeleteProductAttributeOption } from "../mutations"
import type { ProductAttribute, ProductAttributeOption } from "../types"

export const AttributeOptionsSection = ({ attribute }: { attribute: ProductAttribute }) => {
  const prompt = usePrompt()
  const remove = useDeleteProductAttributeOption(attribute.id)

  const onDelete = async (option: ProductAttributeOption) => {
    const confirmed = await prompt({
      title: `Delete ${option.value}?`,
      description: "Products that have it lose it from their value.",
      confirmText: "Delete",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await remove.mutateAsync(option.id)
      toast.success("Option deleted")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete option")
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Options</Heading>
        <ActionMenu groups={[{ actions: [{ icon: <Plus />, label: "Add", to: "add-option" }] }]} />
      </div>
      {attribute.options.length === 0 ? (
        <NoRecords title="No options" message="There are no options to display." />
      ) : (
        attribute.options.map((option) => (
          <div key={option.id} className="flex items-center justify-between px-6 py-3">
            <div className="flex flex-col">
              <Text size="small" weight="plus">
                {option.value}
              </Text>
              <Text size="small" className="text-ui-fg-subtle">
                Rank {option.rank}
              </Text>
            </div>
            <ActionMenu
              groups={[
                { actions: [{ icon: <PencilSquare />, label: "Edit", to: `edit-option/${option.id}` }] },
                { actions: [{ icon: <Trash />, label: "Delete", onClick: () => onDelete(option) }] },
              ]}
            />
          </div>
        ))
      )}
    </Container>
  )
}
