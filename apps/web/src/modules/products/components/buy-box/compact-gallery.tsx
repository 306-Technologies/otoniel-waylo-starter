import { cn } from "@waylo-commerce/ui/lib/utils"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
} from "@/modules/layout/components/icons"
import type { KeyboardEvent } from "react"
import { useState } from "react"

import { EASE, FOCUS } from "./shared"

type Image = { id: string; url: string }

/**
 * One square image with previous and next arrows in the bottom right, for the grouped buy box
 * where there is no room for thumbnails. The arrow keys also flip images when it has focus.
 */
export default function CompactGallery({
  images,
  alt,
  className,
}: {
  images: Image[]
  alt: string
  className?: string
}) {
  const [active, setActive] = useState(0)
  const count = images.length
  if (!count) return null

  // A step from the latest image, so quick repeated clicks all count.
  const step = (by: number) =>
    setActive((current) => (current + by + count) % count)
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") step(1)
    else if (event.key === "ArrowLeft") step(-1)
    else return
    event.preventDefault()
  }

  const arrow = `flex size-8 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md backdrop-blur-sm transition-colors duration-150 hover:bg-card ${EASE} ${FOCUS}`

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`${alt} images`}
      tabIndex={count > 1 ? 0 : undefined}
      onKeyDown={count > 1 ? onKeyDown : undefined}
      className={cn(
        "relative aspect-square shrink-0 overflow-hidden rounded-xl bg-muted",
        FOCUS,
        className
      )}
    >
      {images.map((image, index) => (
        <img
          key={image.id}
          src={image.url}
          alt={index === active ? alt : ""}
          aria-hidden={index !== active}
          loading={index === 0 ? undefined : "lazy"}
          draggable={false}
          decoding="async"
          // The Quick order gallery's motion: the new image slides in from the side it comes
          // from while the old one fades out the other way.
          className={cn(
            "absolute inset-0 size-full object-cover transition duration-700",
            EASE,
            index === active
              ? "translate-x-0 scale-100 opacity-100"
              : index < active
              ? "-translate-x-8 scale-105 opacity-0"
              : "translate-x-8 scale-105 opacity-0"
          )}
        />
      ))}
      {count > 1 && (
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
          <span
            aria-live="polite"
            className="mr-1 rounded-full bg-card/90 px-2 py-1 font-mono text-xs font-medium backdrop-blur-sm"
          >
            {active + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous image"
            className={arrow}
          >
            <ArrowLeftIcon size={14} />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next image"
            className={arrow}
          >
            <ArrowRightIcon size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
