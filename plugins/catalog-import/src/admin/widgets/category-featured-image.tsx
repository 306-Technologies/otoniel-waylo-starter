import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminProductCategory, DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, toast, usePrompt } from "@medusajs/ui"
import { Dropzone } from "@waylo-commerce/admin-ui"
import { useState } from "react"
import { featuredImageOf } from "../features/category-featured-image/api"
import {
  useRemoveCategoryFeaturedImage,
  useSetCategoryFeaturedImage,
} from "../features/category-featured-image/mutations"

const ACCEPT = { "image/jpeg": [], "image/png": [], "image/webp": [], "image/gif": [], "image/avif": [] }
const MAX_SIZE = 10 * 1024 * 1024

const CategoryFeaturedImageWidget = ({ data }: DetailWidgetProps<AdminProductCategory>) => {
  const setImage = useSetCategoryFeaturedImage(data.id)
  const removeImage = useRemoveCategoryFeaturedImage(data.id)
  const prompt = usePrompt()
  // Remounting the dropzone drops its local preview after a failed save.
  const [resetKey, setResetKey] = useState(0)
  const pending = setImage.isPending || removeImage.isPending

  const onFailed = (message: string) => (error: Error) => {
    setResetKey((key) => key + 1)
    toast.error(message, { description: error.message })
  }

  const handleFiles = (files: File[]) => {
    const [file] = files
    if (!file) return
    setImage.mutate(file, {
      onSuccess: () => toast.success("Featured image saved"),
      onError: onFailed("Couldn't save the featured image"),
    })
  }

  const handleRemove = async () => {
    const confirmed = await prompt({
      title: "Remove featured image?",
      description: `The featured image will be removed from ${data.name}.`,
      confirmText: "Remove",
      cancelText: "Cancel",
    })
    if (!confirmed) return
    removeImage.mutate(undefined, {
      onSuccess: () => toast.success("Featured image removed"),
      onError: onFailed("Couldn't remove the featured image"),
    })
  }

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">Featured image</Heading>
      </div>
      <div className="px-6 py-4">
        <Dropzone
          key={resetKey}
          value={featuredImageOf(data.metadata)}
          onFilesSelected={handleFiles}
          onRemove={handleRemove}
          accept={ACCEPT}
          maxSize={MAX_SIZE}
          disabled={pending}
          emptyTitle="Drag and drop an image"
          emptyDescription="JPEG, PNG, WebP, GIF or AVIF, up to 10 MB"
          previewClassName="aspect-video"
        />
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product_category.details.side.after",
})

export default CategoryFeaturedImageWidget
