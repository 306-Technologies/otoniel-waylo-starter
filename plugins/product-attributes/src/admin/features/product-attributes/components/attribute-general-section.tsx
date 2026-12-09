import { ActionMenu, SectionRow } from "@medusajs/dashboard/components"
import { PencilSquare, Trash } from "@medusajs/icons"
import { Container, Heading, toast, usePrompt } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { useNavigate } from "react-router-dom"
import { useDeleteProductAttribute } from "../mutations"
import { type ProductAttribute, TYPE_LABELS } from "../types"

export const AttributeGeneralSection = ({ attribute }: { attribute: ProductAttribute }) => {
  const navigate = useNavigate()
  const prompt = usePrompt()
  const remove = useDeleteProductAttribute(attribute.id)

  const onDelete = async () => {
    const confirmed = await prompt({
      title: `Delete ${attribute.label}?`,
      description: "Every product's value for it is deleted too. This can't be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await remove.mutateAsync()
      toast.success("Product attribute deleted")
      navigate("/settings/product-attributes", { replace: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete product attribute")
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">{attribute.label}</Heading>
        <ActionMenu
          groups={[
            { actions: [{ icon: <PencilSquare />, label: "Edit", to: "edit" }] },
            { actions: [{ icon: <Trash />, label: "Delete", onClick: onDelete }] },
          ]}
        />
      </div>
      <SectionRow title="Handle" value={attribute.handle} />
      <SectionRow title="Type" value={TYPE_LABELS[attribute.type]} />
      {attribute.type === "number" && <SectionRow title="Unit" value={attribute.unit ?? "-"} />}
      <SectionRow title="Filterable" value={attribute.is_filterable ? "Yes" : "No"} />
      <SectionRow title="Visible" value={attribute.is_visible ? "Yes" : "No"} />
      <SectionRow title="Rank" value={String(attribute.rank)} />
      <SectionRow title="Updated" value={formatDateAndTime(attribute.updated_at)} />
    </Container>
  )
}
