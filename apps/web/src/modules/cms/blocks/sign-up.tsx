import type { SignUpBlock } from "@/lib/cms/types"
import { ArrowRightIcon, CheckIcon } from "@/modules/layout/components/icons"
import { Href } from "../components/cms-link"
import CmsImage from "../components/cms-image"
import Section from "../components/section"

const FOCUS = "outline-none focus-visible:shadow-focus"
const EASE = "ease-emphasized motion-reduce:transition-none"

/**
 * The trade account section (Figma "Block 07 · Trade account"): a photo with an optional
 * customer quote beside a card with the heading, benefits, apply button and sign-in link.
 * Stacks on phones and tablets. No form fields yet: nothing receives trade applications.
 */
export default function SignUp({ block }: { block: SignUpBlock }) {
  return (
    <Section
      anchorId={block.anchorId}
      background={block.background}
      label={block.heading}
    >
      <div className="flex flex-col gap-4 small:flex-row">
        <figure className="relative isolate flex aspect-square shrink-0 flex-col justify-end gap-3.5 overflow-hidden rounded-3xl bg-secondary p-6 text-white xsmall:p-8 small:w-5/12">
          {block.image && (
            <>
              <CmsImage
                image={block.image}
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="absolute inset-0 -z-10 size-full object-cover"
              />
              <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent from-50% to-black/60"
              />
            </>
          )}
          {block.quote && (
            <blockquote className="max-w-md text-lg font-medium leading-snug xsmall:text-xl">
              <p>“{block.quote}”</p>
            </blockquote>
          )}
          {block.attribution && (
            <figcaption className="label-mono text-white/80">
              {block.attribution}
            </figcaption>
          )}
        </figure>

        <div className="flex flex-1 flex-col justify-center gap-6 rounded-3xl bg-card p-6 text-card-foreground xsmall:p-10">
          <h2 className="heading-section">{block.heading}</h2>

          {block.benefits.length > 0 && (
            <ul className="flex flex-col gap-3">
              {block.benefits.map((benefit) => (
                <li key={benefit.id} className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
                  >
                    <CheckIcon size={13} />
                  </span>
                  {benefit.text}
                </li>
              ))}
            </ul>
          )}

          {(block.link || block.signInLink) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              {block.link && (
                <Href
                  href={block.link.href}
                  newTab={block.link.newTab}
                  className={`group inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary/90 ${EASE} ${FOCUS}`}
                >
                  {block.link.label}
                  <ArrowRightIcon
                    className={`transition-transform duration-200 group-hover:translate-x-0.5 ${EASE}`}
                  />
                </Href>
              )}
              {block.signInLink && (
                <p className="text-sm text-muted-foreground">
                  {block.signInPrompt && <>{block.signInPrompt} </>}
                  <Href
                    href={block.signInLink.href}
                    newTab={block.signInLink.newTab}
                    className={`rounded-sm font-medium text-foreground underline underline-offset-4 hover:no-underline ${FOCUS}`}
                  >
                    {block.signInLink.label}
                  </Href>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </Section>
  )
}
