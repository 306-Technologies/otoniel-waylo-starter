import { createQuoteMessage } from "@/lib/data/quotes"
import { placedByName } from "@/lib/util/order-row"
import Kbd, { useModifierKey } from "@/modules/layout/components/kbd"
import type { StoreQuote } from "@/types"
import type { AdminOrderPreview } from "@medusajs/types"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@waylo-commerce/ui/components/select"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { MessageSquareIcon, SendIcon, XIcon } from "lucide-react"
import { useState, type FormEvent, type KeyboardEvent } from "react"

// Messages can be written while the quote is still being worked out.
const OPEN_STATUSES: StoreQuote["status"][] = [
  "pending_merchant",
  "pending_customer",
  "customer_rejected",
]
const WHOLE_QUOTE = "whole"

type QuoteMessage = StoreQuote["messages"][number]
type MessageLine = {
  title: string
  sku?: string | null
  thumbnail?: string | null
}

const authorName = (
  author:
    | { first_name?: string | null; last_name?: string | null }
    | null
    | undefined
) => [author?.first_name, author?.last_name].filter(Boolean).join(" ")

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("")

const LineThumbnail = ({ src }: { src?: string | null }) => (
  <span className="size-5 shrink-0 overflow-hidden rounded-md bg-muted">
    {src && (
      <img src={src} alt="" loading="lazy" className="size-full object-cover" />
    )}
  </span>
)

/** The line a message or draft is about: thumbnail, title, then SKU. */
const LineReference = ({ line }: { line: MessageLine | null }) => (
  <span className="flex min-w-0 items-center gap-1.5 text-xs">
    {line && <LineThumbnail src={line.thumbnail} />}
    <span className="shrink-0 text-muted-foreground">About</span>
    <span className="truncate font-medium">
      {line ? line.title : "a removed line"}
    </span>
    {line?.sku && (
      <span className="shrink-0 font-mono text-muted-foreground">
        {line.sku}
      </span>
    )}
  </span>
)

/** One message. The buyer's side sits on the right, the seller's on the left. */
const MessageBubble = ({
  message,
  author,
  line,
}: {
  message: QuoteMessage
  author: string
  line?: MessageLine | null
}) => {
  const mine = !message.admin_id
  const avatar = (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
        mine
          ? "bg-secondary text-secondary-foreground"
          : "border border-border bg-card"
      )}
    >
      {initials(author)}
    </span>
  )

  return (
    <li className={cn("flex items-start gap-3", mine && "justify-end")}>
      {!mine && avatar}
      <div
        className={cn(
          "flex min-w-0 max-w-md flex-col gap-1.5",
          mine ? "items-end" : "items-start"
        )}
      >
        <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
          <span className="font-semibold">{author}</span>
          {!mine && (
            <span className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">
              Seller
            </span>
          )}
          <span className="text-muted-foreground">
            {formatDateAndTime(message.created_at)}
          </span>
        </span>
        {line !== undefined && <LineReference line={line} />}
        <p
          className={cn(
            "whitespace-pre-wrap break-words rounded-xl px-3.5 py-2.5 text-sm",
            mine
              ? "bg-accent ring-1 ring-inset ring-primary/20"
              : "bg-card ring-1 ring-inset ring-border"
          )}
        >
          {message.text}
        </p>
      </div>
      {mine && avatar}
    </li>
  )
}

/**
 * The conversation with the seller, about the whole quote or one line (Figma "Card/Messages").
 */
const QuoteMessages = ({
  quote,
  preview,
  canWrite,
}: {
  quote: StoreQuote
  preview: AdminOrderPreview
  canWrite: boolean
}) => {
  const modifier = useModifierKey()
  const [text, setText] = useState("")
  const [about, setAbout] = useState(WHOLE_QUOTE)
  const [sending, setSending] = useState(false)
  const items = preview.items ?? []
  const lines = new Map<string, MessageLine>(
    items.map((item) => [
      item.id,
      {
        title: item.product_title ?? item.title,
        sku: item.variant_sku,
        thumbnail: item.thumbnail,
      },
    ])
  )
  const selectedLine = about === WHOLE_QUOTE ? null : lines.get(about) ?? null
  const messages = [...quote.messages].sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
  )
  const count = messages.length

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending) return
    if (!text.trim()) {
      toast.error("Write a message first")
      return
    }
    setSending(true)
    createQuoteMessage(quote.id, {
      text: text.trim(),
      item_id: about === WHOLE_QUOTE ? undefined : about,
    })
      .then(() => {
        setText("")
        setAbout(WHOLE_QUOTE)
      })
      .catch((error: Error) => toast.error(error.message))
      .finally(() => setSending(false))
  }

  // ⌘↵ / Ctrl+↵ sends, as in the admin.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <section className="flex flex-col overflow-hidden rounded-3xl bg-card text-card-foreground">
      <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-semibold">Messages</h2>
          <p className="text-ui text-muted-foreground">
            The seller sees these with your quote.
          </p>
        </div>
        {count > 0 && (
          <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
            {count === 1 ? "1 message" : `${count} messages`}
          </span>
        )}
      </div>

      <div className="border-t border-border bg-card bg-dots bg-dots-size px-5 py-6">
        {count ? (
          <ol className="flex flex-col gap-7">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                author={
                  message.admin_id
                    ? authorName(message.admin) || "Seller"
                    : authorName(message.customer) ||
                      placedByName(quote.customer)
                }
                line={
                  message.item_id
                    ? lines.get(message.item_id) ?? null
                    : undefined
                }
              />
            ))}
          </ol>
        ) : (
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card">
              <MessageSquareIcon aria-hidden size={17} />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-medium">No messages yet</span>
              <span className="text-ui text-muted-foreground">
                Ask about a line, a delivery date or a price. The seller sees it
                with the quote.
              </span>
            </span>
          </div>
        )}
      </div>

      {canWrite && OPEN_STATUSES.includes(quote.status) && (
        <form onSubmit={send} className="border-t border-border px-5 py-4">
          {/* One field: the line being discussed, the text, then the toolbar. */}
          <div className="flex flex-col rounded-xl border border-input bg-muted/50 focus-within:shadow-focus">
            {selectedLine && (
              <div className="flex items-center gap-2 border-b border-border px-3.5 py-2">
                <span className="flex min-w-0 flex-1">
                  <LineReference line={selectedLine} />
                </span>
                <button
                  type="button"
                  aria-label="Message about the whole quote"
                  onClick={() => setAbout(WHOLE_QUOTE)}
                  className="rounded-md p-0.5 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:shadow-focus"
                >
                  <XIcon aria-hidden size={14} />
                </button>
              </div>
            )}
            <label className="sr-only" htmlFor="quote-message">
              Message
            </label>
            <textarea
              id="quote-message"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Write a message to the seller…"
              rows={3}
              className="w-full resize-none bg-transparent px-3.5 pt-3 text-sm outline-none placeholder:text-muted-foreground"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-2">
              <Select value={about} onValueChange={setAbout}>
                <SelectTrigger
                  className="h-auto w-auto max-w-full gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-ui shadow-none"
                  aria-label="Message about"
                >
                  <span className="text-muted-foreground">About:</span>
                  <span className="truncate font-semibold">
                    {selectedLine
                      ? selectedLine.sku ?? selectedLine.title
                      : "The whole quote"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={WHOLE_QUOTE}>The whole quote</SelectItem>
                  {items.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      <span className="flex items-center gap-2">
                        <LineThumbnail src={item.thumbnail} />
                        <span>{item.product_title ?? item.title}</span>
                        {item.variant_sku && (
                          <span className="font-mono text-xs text-muted-foreground">
                            {item.variant_sku}
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex shrink-0 items-center gap-2">
                <Kbd
                  keys={[modifier, "↵"]}
                  className="hidden small:inline-flex"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-ui font-semibold text-background outline-none transition-opacity hover:opacity-90 focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50"
                >
                  Send
                  <SendIcon aria-hidden size={14} />
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </section>
  )
}

export default QuoteMessages
