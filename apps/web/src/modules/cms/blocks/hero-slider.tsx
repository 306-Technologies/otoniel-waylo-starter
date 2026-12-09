import { cn } from "@waylo-commerce/ui/lib/utils"
import type { HeroSliderBlock } from "@/lib/cms/types"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
} from "@/modules/layout/components/icons"
import type { KeyboardEvent, PointerEvent } from "react"
import { useEffect, useRef, useState } from "react"
import HeroPanel from "../components/hero-panel"
import Section from "../components/section"

const EASE = "ease-emphasized motion-reduce:transition-none"

// Both arrows share one box. Disabled is a muted outline, not a fade, so the two never look
// like different sizes.
const ARROW = `flex size-10 items-center justify-center rounded-full border transition-colors duration-150 disabled:cursor-default disabled:border-border disabled:bg-card disabled:text-muted-foreground ${EASE}`

const pad = (n: number) => String(n).padStart(2, "0")

/** How far a mouse drag must travel to move to the next slide. */
const DRAG_THRESHOLD = 60

// Same curve as EASE, approximated: fast start, long soft landing.
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * The slider hero: slides side by side with the next one peeking, each at a fixed aspect
 * ratio. Touch and trackpads scroll natively with scroll snap; a mouse drags the track. The
 * controls and drag release animate the scroll with an eased curve. No autoplay.
 */
export default function HeroSlider({
  block,
  first,
}: {
  block: HeroSliderBlock
  first: boolean
}) {
  const track = useRef<HTMLDivElement>(null)
  const frame = useRef(0)
  const drag = useRef<{
    x: number
    left: number
    from: number
    moved: boolean
  } | null>(null)
  const [active, setActive] = useState(0)
  const [dragging, setDragging] = useState(false)
  const count = block.slides.length
  const multiple = count > 1

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // The last slide can't scroll to the start of the track, so the end of the scroll counts as it.
  const onScroll = () => {
    const el = track.current
    const slide = el?.children[0] as HTMLElement | undefined
    if (!el || !slide) return
    const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2
    const step = slide.offsetWidth + parseFloat(getComputedStyle(el).columnGap)
    setActive(atEnd ? count - 1 : Math.round(el.scrollLeft / step))
  }

  // The browser can restore the track's scroll before hydration without a scroll event.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onScroll(), [])

  // Snap is switched off while the script moves the track, or the browser re-snaps every frame.
  const setSnap = (on: boolean) => {
    if (track.current) track.current.style.scrollSnapType = on ? "" : "none"
  }

  const goTo = (index: number) => {
    const el = track.current
    const target = Math.max(0, Math.min(count - 1, index))
    const slide = el?.children[target] as HTMLElement | undefined
    if (!el || !slide) return
    cancelAnimationFrame(frame.current)
    const to = Math.min(
      slide.offsetLeft - el.offsetLeft,
      el.scrollWidth - el.clientWidth
    )
    const from = el.scrollLeft
    if (reducedMotion() || Math.abs(to - from) < 1) {
      el.scrollLeft = to
      setSnap(true)
      return
    }
    setSnap(false)
    const duration = Math.min(900, 450 + Math.abs(to - from) * 0.25)
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      el.scrollLeft = from + (to - from) * easeOut(t)
      if (t < 1) frame.current = requestAnimationFrame(tick)
      else setSnap(true)
    }
    frame.current = requestAnimationFrame(tick)
  }

  // Mouse only: touch and pens already scroll the track natively.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const el = track.current
    if (!el || event.pointerType !== "mouse" || event.button !== 0) return
    cancelAnimationFrame(frame.current)
    setSnap(false)
    drag.current = {
      x: event.clientX,
      left: el.scrollLeft,
      from: active,
      moved: false,
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = track.current
    const state = drag.current
    if (!el || !state) return
    const delta = event.clientX - state.x
    if (!state.moved && Math.abs(delta) > 4) {
      state.moved = true
      setDragging(true)
      el.setPointerCapture(event.pointerId)
    }
    if (state.moved) el.scrollLeft = state.left - delta
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state) return
    drag.current = null
    setDragging(false)
    if (!state.moved) {
      setSnap(true)
      return
    }
    const delta = event.clientX - state.x
    const step = Math.abs(delta) > DRAG_THRESHOLD ? (delta < 0 ? 1 : -1) : 0
    goTo(state.from + step)
    // Swallow the click that ends a drag, so releasing over a link doesn't follow it.
    const el = track.current
    if (el) {
      const stop = (e: MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
      }
      el.addEventListener("click", stop, { capture: true, once: true })
      setTimeout(() => el.removeEventListener("click", stop, true), 0)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault()
      goTo(active + 1)
    } else if (event.key === "ArrowLeft") {
      event.preventDefault()
      goTo(active - 1)
    }
  }

  return (
    <Section anchorId={block.anchorId} background={block.background}>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={block.slides[0].heading}
        onKeyDown={multiple ? onKeyDown : undefined}
        className="flex flex-col gap-4"
      >
        <div
          ref={track}
          onScroll={multiple ? onScroll : undefined}
          onPointerDown={multiple ? onPointerDown : undefined}
          onPointerMove={multiple ? onPointerMove : undefined}
          onPointerUp={multiple ? endDrag : undefined}
          onPointerCancel={multiple ? endDrag : undefined}
          onDragStart={(event) => event.preventDefault()}
          className={cn(
            "flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            multiple && "cursor-grab",
            dragging && "cursor-grabbing select-none"
          )}
        >
          {block.slides.map((slide, index) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              data-active={index === active}
              className={cn(
                "group/slide shrink-0 snap-start [container-type:inline-size]",
                multiple ? "basis-11/12 small:basis-2/3" : "basis-full"
              )}
            >
              <HeroPanel
                fluid
                // The first slide of the first hero on a page is its h1.
                headingLevel={first && index === 0 ? "h1" : "h2"}
                heading={slide.heading}
                body={slide.body}
                links={slide.links}
                image={slide.image}
                mobileImage={slide.mobileImage}
                priority={first && index === 0}
                sizes={
                  multiple
                    ? "(min-width: 1024px) 55vw, 88vw"
                    : "(min-width: 1024px) 80vw, 100vw"
                }
                // Inactive slides sit dimmed with the image zoomed in and the copy lowered;
                // becoming active eases all three back.
                className={cn(
                  "after:pointer-events-none after:absolute after:inset-0 after:bg-black/35 after:opacity-0 after:transition-opacity after:duration-500 after:ease-emphasized group-data-[active=false]/slide:after:opacity-100 motion-reduce:after:transition-none"
                )}
                imageClassName={cn(
                  "transition-transform duration-1000 group-data-[active=false]/slide:scale-110",
                  EASE
                )}
                contentClassName={cn(
                  "transition delay-150 duration-700 group-data-[active=false]/slide:translate-y-6 group-data-[active=false]/slide:opacity-0 group-data-[active=false]/slide:delay-0 group-data-[active=false]/slide:duration-300",
                  EASE
                )}
              />
            </div>
          ))}
        </div>

        {multiple && (
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-3.5">
              <p aria-live="polite" className="label-mono">
                {pad(active + 1)} / {pad(count)}
              </p>
              <div className="flex items-center gap-1">
                {block.slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Go to slide ${index + 1}`}
                    aria-current={index === active}
                    className="py-2"
                  >
                    <span
                      className={cn(
                        "block h-1 rounded-full transition-all duration-300",
                        EASE,
                        index === active
                          ? "w-14 bg-foreground"
                          : "w-7 bg-border hover:bg-muted-foreground"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goTo(active - 1)}
                disabled={active === 0}
                aria-label="Previous slide"
                className={cn(
                  ARROW,
                  "border-border bg-card text-foreground enabled:hover:bg-muted"
                )}
              >
                <ArrowLeftIcon />
              </button>
              <button
                type="button"
                onClick={() => goTo(active + 1)}
                disabled={active === count - 1}
                aria-label="Next slide"
                className={cn(
                  ARROW,
                  "border-foreground bg-foreground text-background enabled:hover:bg-foreground/85"
                )}
              >
                <ArrowRightIcon />
              </button>
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}
