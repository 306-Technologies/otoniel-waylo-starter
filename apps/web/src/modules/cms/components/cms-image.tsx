import type { CmsImage as Image } from "@/lib/cms/types"
import type { CSSProperties } from "react"

/** Phones: below the `xsmall` screen. Keep in step with `.hero-ratio` in globals.css. */
export const MOBILE_MEDIA = "(max-width: 511px)"

const position = (image: Image) =>
  image.focal ? `${image.focal.x}% ${image.focal.y}%` : "50% 50%"

const srcSet = (image: Image) =>
  image.sources.map((s) => `${s.url} ${s.width}w`).join(", ")

/**
 * An image from the CMS media origin. `sizes` describes how wide it is drawn. A cover crop is
 * centred on the editor's focal point. With `mobile`, phones get that image instead (and its
 * own focal point); a CSS variable carries each one because a `<picture>` has a single `<img>`.
 */
export default function CmsImage({
  image,
  mobile,
  sizes,
  mobileSizes = sizes,
  className,
  priority = false,
}: {
  image: Image
  mobile?: Image | null
  sizes: string
  mobileSizes?: string
  className?: string
  priority?: boolean
}) {
  const style = {
    "--focal": position(image),
    "--focal-mobile": position(mobile ?? image),
  } as CSSProperties

  const img = (
    <img
      src={image.url}
      srcSet={srcSet(image)}
      sizes={sizes}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      style={style}
      className={`cms-image ${className ?? ""}`}
    />
  )

  if (!mobile) return img
  return (
    <picture>
      <source
        media={MOBILE_MEDIA}
        srcSet={srcSet(mobile)}
        sizes={mobileSizes}
        width={mobile.width}
        height={mobile.height}
      />
      {img}
    </picture>
  )
}
