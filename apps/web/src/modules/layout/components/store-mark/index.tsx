import { cn } from "@waylo-commerce/ui/lib/utils"
import { STORE_NAME } from "@/lib/brand"
import type { ImagePair } from "@/lib/theme"
import CmsImage from "@/modules/cms/components/cms-image"
import { rootRouteId, useLoaderData } from "@tanstack/react-router"

const SIZES = {
  // Header and checkout header.
  md: {
    logo: "h-8 max-w-[160px]",
    logoSizes: "160px",
    name: "small:text-xl text-lg",
    // Above the fold.
    priority: true,
  },
  // Footer.
  lg: {
    logo: "h-10 max-w-[200px]",
    logoSizes: "200px",
    name: "text-2xl",
    priority: false,
  },
} as const

/**
 * Both versions of an image, the `dark` class on `<html>` picking one. That class follows the
 * theme's mode, including "system", so this works whatever the merchant chose.
 */
function ThemedImage({
  pair,
  alt,
  sizes,
  priority,
  className,
}: {
  pair: Extract<ImagePair, { light: object }>
  alt: string
  sizes: string
  priority: boolean
  className: string
}) {
  if (pair.light.url === pair.dark.url) {
    return (
      <CmsImage
        image={{ ...pair.light, alt }}
        sizes={sizes}
        priority={priority}
        className={className}
      />
    )
  }
  return (
    <>
      <CmsImage
        image={{ ...pair.light, alt }}
        sizes={sizes}
        priority={priority}
        className={cn("dark:hidden", className)}
      />
      <CmsImage
        image={{ ...pair.dark, alt }}
        sizes={sizes}
        priority={priority}
        className={cn("hidden dark:block", className)}
      />
    </>
  )
}

/**
 * The store's logo from the CMS theme. Without one, the logo icon (or the brand square) and the
 * store name. Goes inside the home link, so the logo's alt text is the store name.
 */
export default function StoreMark({
  size = "md",
  heading = false,
}: {
  size?: keyof typeof SIZES
  /** Wraps the mark in the page's `h1`, as the header layouts do. */
  heading?: boolean
}) {
  // Every route that renders this sits under the root, so its loader has finished.
  const { logo, icon } = useLoaderData({ from: rootRouteId })
  const styles = SIZES[size]
  const Wrapper = heading ? "h1" : "span"

  if (logo.light) {
    return (
      <Wrapper className="flex items-center">
        <ThemedImage
          pair={logo}
          alt={STORE_NAME}
          sizes={styles.logoSizes}
          priority={styles.priority}
          className={cn("w-auto object-contain object-left", styles.logo)}
        />
      </Wrapper>
    )
  }

  return (
    <>
      {icon.light ? (
        <ThemedImage
          pair={icon}
          alt=""
          sizes="24px"
          priority={styles.priority}
          className="size-6 rounded-sm object-contain"
        />
      ) : (
        <span aria-hidden className="size-5 rounded-sm bg-primary" />
      )}
      <Wrapper className={cn("font-display leading-none", styles.name)}>
        {STORE_NAME}
      </Wrapper>
    </>
  )
}
