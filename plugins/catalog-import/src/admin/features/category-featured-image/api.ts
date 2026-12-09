import { sdk } from "../../lib/sdk"

// The category's featured image is its URL in `metadata.featured_image`.
export const FEATURED_IMAGE_KEY = "featured_image"

export const featuredImageOf = (metadata: Record<string, unknown> | null | undefined) => {
  const value = metadata?.[FEATURED_IMAGE_KEY]
  return typeof value === "string" && value ? value : null
}

// Medusa replaces a category's metadata on update, so read the current
// metadata first and change only our key.
const writeFeaturedImage = async (categoryId: string, url: string | null) => {
  const { product_category } = await sdk.admin.productCategory.retrieve(categoryId, { fields: "id,metadata" })
  const { [FEATURED_IMAGE_KEY]: _previous, ...rest } = product_category.metadata ?? {}
  const metadata = url ? { ...rest, [FEATURED_IMAGE_KEY]: url } : rest
  return sdk.admin.productCategory.update(categoryId, { metadata })
}

const uploadImage = async (file: File) => {
  const { files } = await sdk.admin.upload.create({ files: [file] })
  const [uploaded] = files
  if (!uploaded) {
    throw new Error("The upload returned no file")
  }
  return uploaded.url
}

export const categoryFeaturedImageApi = {
  set: async (categoryId: string, file: File) => writeFeaturedImage(categoryId, await uploadImage(file)),
  remove: (categoryId: string) => writeFeaturedImage(categoryId, null),
}
