import type { FaqBlock } from "@/lib/cms/types"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@waylo-commerce/ui/components/accordion"
import { MinusIcon, PlusIcon } from "@/modules/layout/components/icons"
import { Href } from "../components/cms-link"
import RichText from "../components/rich-text"
import Section from "../components/section"

const FOCUS = "outline-none focus-visible:shadow-focus"
const EASE = "ease-emphasized motion-reduce:transition-none"

/**
 * FAQ (Figma "Block 08 · FAQ"): a card with the heading, intro and contact button beside an
 * accordion (the shared `Accordion`). The first question starts open and any number can be
 * open at once. Without a heading, intro or button, the questions take the full width.
 *
 * From `small` the card padding moves onto the columns so the split matches the Sign up
 * section: the aside is 5/12 of the card, like its photo, and the questions start where its
 * card's text does (its `gap-4` plus `p-10`).
 */
export default function Faq({ block }: { block: FaqBlock }) {
  const aside = block.heading || block.intro || block.contactLink
  return (
    <Section
      anchorId={block.anchorId}
      background={block.background}
      label={block.heading ?? undefined}
    >
      <div className="flex flex-col gap-8 rounded-3xl bg-card px-6 pb-6 pt-8 text-card-foreground xsmall:px-10 xsmall:pb-8 xsmall:pt-10 small:flex-row small:gap-0 small:p-0">
        {aside && (
          <div className="flex shrink-0 flex-col items-start gap-4 small:w-5/12 small:pb-8 small:pl-10 small:pr-6 small:pt-10">
            {block.heading && (
              <h2 className="heading-section">{block.heading}</h2>
            )}
            {block.intro && (
              <p className="max-w-sm whitespace-pre-line text-base leading-normal text-muted-foreground">
                {block.intro}
              </p>
            )}
            {block.contactLink && (
              <Href
                href={block.contactLink.href}
                newTab={block.contactLink.newTab}
                className={`inline-flex items-center rounded-xl border border-border px-5 py-3 text-sm font-semibold transition-colors duration-150 hover:bg-muted ${EASE} ${FOCUS}`}
              >
                {block.contactLink.label}
              </Href>
            )}
          </div>
        )}

        <Accordion
          type="multiple"
          defaultValue={block.items[0] ? [block.items[0].id] : []}
          className={`flex min-w-0 flex-1 flex-col divide-y divide-border small:pb-8 small:pr-10 small:pt-10 ${
            aside ? "small:pl-14" : "small:pl-10"
          }`}
        >
          {block.items.map((item) => (
            <AccordionItem
              key={item.id}
              value={item.id}
              className="py-4 first:pt-0 small:first:pt-4"
            >
              <AccordionTrigger
                indicator={
                  // Plus turns into minus: both are stacked and cross-fade as they rotate.
                  <span
                    aria-hidden
                    className="grid shrink-0 place-items-center"
                  >
                    <PlusIcon
                      size={18}
                      className={`col-start-1 row-start-1 text-muted-foreground transition-[transform,opacity] duration-300 group-data-[state=open]:rotate-90 group-data-[state=open]:opacity-0 ${EASE}`}
                    />
                    <MinusIcon
                      size={18}
                      className={`col-start-1 row-start-1 -rotate-90 text-foreground opacity-0 transition-[transform,opacity] duration-300 group-data-[state=open]:rotate-0 group-data-[state=open]:opacity-100 ${EASE}`}
                    />
                  </span>
                }
              >
                {item.question}
              </AccordionTrigger>
              <AccordionContent>
                <RichText
                  nodes={item.answer}
                  className="max-w-2xl pt-2.5 text-muted-foreground"
                />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </Section>
  )
}
