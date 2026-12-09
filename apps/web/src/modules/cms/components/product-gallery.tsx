import { cn } from "@waylo-commerce/ui/lib/utils"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
} from "@/modules/layout/components/icons"
import { useRef, useState } from "react"
import type { KeyboardEvent, PointerEvent } from "react"

type Image = { id: string; url: string }

const FOCUS = "outline-none focus-visible:shadow-focus"
const MOTION = "ease-emphasized motion-reduce:transition-none"
/** Horizontal travel, in px, that counts as a swipe. */
const SWIPE = 50
const MAX_THUMBS = 4

/**
 * A main image with thumbnails. Images are stacked, so changing one slides the new image in
 * from the side it comes from while the old one fades out the other way. Swipe or drag the
 * main image, use the arrows (on hover or focus), the arrow keys, or a thumbnail.
 */
export default function ProductGallery({
  images,
  alt,
  className,
}: {
  images: Image[]
  alt: string
  className?: string
}) {
  const [active, setActive] = useState(0)
  const start = useRef<number | null>(null)
  const count = Math.min(images.length, MAX_THUMBS)
  const shown = images.slice(0, count)

  if (!shown.length) return null

  const go = (index: number) => setActive((index + count) % count)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (count < 2) return
    start.current = event.clientX
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (start.current === null) return
    const travel = event.clientX - start.current
    start.current = null
    if (Math.abs(travel) >= SWIPE) go(active + (travel < 0 ? 1 : -1))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") go(active + 1)
    else if (event.key === "ArrowLeft") go(active - 1)
    else return
    event.preventDefault()
  }

  const arrow = `absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md backdrop-blur-sm transition duration-300 hover:bg-card group-hover/gallery:opacity-100 focus-visible:opacity-100 opacity-0 ${MOTION} ${FOCUS}`

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={`${alt} images`}
        tabIndex={count > 1 ? 0 : undefined}
        onKeyDown={count > 1 ? onKeyDown : undefined}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
        className={cn(
          "group/gallery relative aspect-portrait touch-pan-y select-none overflow-hidden rounded-xl bg-muted",
          count > 1 && "cursor-grab active:cursor-grabbing",
          FOCUS
        )}
      >
        {shown.map((image, index) => (
          <img
            key={image.id}
            src={image.url}
            alt={index === active ? alt : ""}
            aria-hidden={index !== active}
            draggable={false}
            loading={index === 0 ? undefined : "lazy"}
            decoding="async"
            className={cn(
              "absolute inset-0 size-full object-cover transition duration-700",
              MOTION,
              index === active
                ? "translate-x-0 scale-100 opacity-100"
                : index < active
                ? "-translate-x-8 scale-105 opacity-0"
                : "translate-x-8 scale-105 opacity-0"
            )}
          />
        ))}

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => go(active - 1)}
              onPointerDown={(event) => event.stopPropagation()}
              className={`${arrow} left-3`}
            >
              <ArrowLeftIcon />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => go(active + 1)}
              onPointerDown={(event) => event.stopPropagation()}
              className={`${arrow} right-3`}
            >
              <ArrowRightIcon />
            </button>
            <p
              aria-live="polite"
              className="label-mono absolute bottom-3 right-3 rounded-full bg-card/90 px-2.5 py-1 text-foreground backdrop-blur-sm"
            >
              {active + 1} / {count}
            </p>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="grid grid-cols-4 gap-2.5">
          {shown.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => go(index)}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={index === active}
              className={cn(
                "group/thumb aspect-square overflow-hidden rounded-lg bg-muted ring-offset-2 ring-opacity-20 ring-offset-card transition duration-300",
                MOTION,
                FOCUS,
                index === active
                  ? "ring-2 ring-foreground"
                  : "opacity-60 hover:opacity-100"
              )}
            >
              <img
                src={image.url}
                alt=""
                draggable={false}
                loading="lazy"
                decoding="async"
                className={`size-full object-cover transition-transform duration-500 group-hover/thumb:scale-105 ${MOTION}`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
