import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { KeyboundForm, Thumbnail } from "@medusajs/dashboard/components";
import { ChevronDownMini, PaperPlane, XMarkMini } from "@medusajs/icons";
import {
  Avatar,
  Button,
  clx,
  Container,
  DropdownMenu,
  Heading,
  IconButton,
  Kbd,
  Text,
  toast,
} from "@medusajs/ui";
import { formatDateAndTime } from "@waylo-commerce/utils";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useCreateQuoteMessage } from "../mutations";
import {
  QuoteMessageFormSchema,
  type QuoteMessageFormValues,
} from "../schemas/quote-message-form.schema";
import type { AdminQuote, QuotePreview } from "../types";

const NO_ITEM = "none";
const OPEN_STATUSES: AdminQuote["status"][] = [
  "pending_merchant",
  "pending_customer",
  "customer_rejected",
];

type QuoteMessage = AdminQuote["messages"][number];
type MessageLine = {
  title: string;
  sku?: string | null;
  thumbnail?: string | null;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// The line a message or draft is about: thumbnail, title, then SKU.
const LineReference = ({ line }: { line: MessageLine | null }) => (
  <div className="flex min-w-0 items-center gap-x-1.5 ">
    {line && <Thumbnail src={line.thumbnail} size="small" />}
    <Text size="xsmall" className="text-ui-fg-muted shrink-0">
      About
    </Text>
    <Text size="xsmall" weight="plus" className="text-ui-fg-subtle truncate">
      {line ? line.title : "a removed line"}
    </Text>
    {line?.sku && (
      <Text size="xsmall" className="text-ui-fg-muted shrink-0">
        {line.sku}
      </Text>
    )}
  </div>
);

const MessageBubble = ({
  message,
  line,
}: {
  message: QuoteMessage;
  line?: MessageLine | null;
}) => {
  const fromMerchant = Boolean(message.admin_id);
  const author = message.admin ?? message.customer;
  const name =
    [author?.first_name, author?.last_name].filter(Boolean).join(" ") ||
    (fromMerchant ? "Merchant" : "Buyer");
  const avatar = <Avatar fallback={initials(name)} size="small" />;

  return (
    <div
      className={clx("flex items-start gap-x-3", {
        "justify-end": fromMerchant,
      })}
    >
      {!fromMerchant && avatar}
      <div
        className={clx("flex max-w-md flex-col gap-y-1", {
          "items-end": fromMerchant,
          "items-start": !fromMerchant,
        })}
      >
        <div className="flex items-center gap-x-1.5">
          <Text size="xsmall" weight="plus" className="text-ui-fg-subtle">
            {name}
          </Text>
          <Text size="xsmall" className="text-ui-fg-muted">
            {formatDateAndTime(message.created_at)}
          </Text>
        </div>
        {line !== undefined && <LineReference line={line} />}
        <div
          className={clx("rounded-xl border px-3 py-2", {
            "bg-ui-tag-blue-bg border-ui-tag-blue-border": fromMerchant,
            "bg-ui-bg-component": !fromMerchant,
          })}
        >
          <Text
            size="small"
            className="text-ui-fg-base whitespace-pre-wrap break-words"
          >
            {message.text}
          </Text>
        </div>
      </div>
      {fromMerchant && avatar}
    </div>
  );
};

export const QuoteMessagesSection = ({
  quote,
  preview,
}: {
  quote: AdminQuote;
  preview?: QuotePreview;
}) => {
  const create = useCreateQuoteMessage(quote.id);
  const items = preview?.items ?? quote.draft_order.items;
  const lines = useMemo(
    () =>
      new Map<string, MessageLine>(
        items.map((item) => [
          item.id,
          {
            title: item.title,
            sku: item.variant_sku,
            thumbnail: item.thumbnail,
          },
        ]),
      ),
    [items],
  );
  const form = useForm<QuoteMessageFormValues>({
    resolver: standardSchemaResolver(QuoteMessageFormSchema),
    defaultValues: { text: "", item_id: NO_ITEM },
  });
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const itemId = useWatch({ control, name: "item_id" });
  const selectedLine =
    itemId && itemId !== NO_ITEM ? (lines.get(itemId) ?? null) : null;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync({
        text: values.text,
        item_id: values.item_id === NO_ITEM ? null : values.item_id,
      });
      form.reset();
      toast.success("Message sent");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't send message",
      );
    }
  });

  const count = quote.messages.length;

  return (
    <Container className="divide-y p-0 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h2">Messages</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            The buyer sees these on their quote.
          </Text>
        </div>
        {count > 0 && (
          <Text size="small" className="text-ui-fg-muted">
            {count === 1 ? "1 message" : `${count} messages`}
          </Text>
        )}
      </div>
      <div className="bg-ui-bg-subtle flex flex-col gap-y-4 px-6 py-6">
        {count === 0 ? (
          <Text size="small" className="text-ui-fg-subtle">
            No messages yet.
          </Text>
        ) : (
          quote.messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              line={
                message.item_id
                  ? (lines.get(message.item_id) ?? null)
                  : undefined
              }
            />
          ))
        )}
      </div>
      {OPEN_STATUSES.includes(quote.status) && (
        <KeyboundForm
          noValidate
          onSubmit={onSubmit}
          className="flex flex-col gap-y-2 px-6 py-4"
        >
          {/* One field: the line being discussed, the text, then the toolbar. */}
          <div className="bg-ui-bg-field shadow-borders-base focus-within:shadow-borders-interactive-with-active flex flex-col rounded-lg">
            {selectedLine && (
              <div className="flex items-center gap-x-2 border-b px-3 py-2">
                <div className="flex min-w-0 flex-1">
                  <LineReference line={selectedLine} />
                </div>
                <IconButton
                  type="button"
                  size="2xsmall"
                  variant="transparent"
                  aria-label="Message about the whole quote"
                  onClick={() => setValue("item_id", NO_ITEM)}
                >
                  <XMarkMini />
                </IconButton>
              </div>
            )}
            <textarea
              aria-label="Message"
              aria-invalid={Boolean(errors.text)}
              placeholder="Write a message to the buyer…"
              className="txt-small text-ui-fg-base placeholder:text-ui-fg-muted min-h-[60px] w-full resize-none bg-transparent px-3 pt-2 outline-none"
              {...register("text")}
            />
            <div className="flex items-center justify-between gap-x-2 px-2 pb-2">
              <DropdownMenu>
                <DropdownMenu.Trigger asChild>
                  <Button type="button" size="small" variant="secondary">
                    <span className="text-ui-fg-muted">About:</span>
                    {selectedLine
                      ? (selectedLine.sku ?? selectedLine.title)
                      : "Whole quote"}
                    <ChevronDownMini className="text-ui-fg-muted" />
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content align="start">
                  <DropdownMenu.RadioGroup
                    value={itemId}
                    onValueChange={(value) => setValue("item_id", value)}
                  >
                    <DropdownMenu.RadioItem value={NO_ITEM}>
                      Whole quote
                    </DropdownMenu.RadioItem>
                    <DropdownMenu.Separator />
                    {items.map((item) => (
                      <DropdownMenu.RadioItem key={item.id} value={item.id}>
                        <div className="flex items-center gap-x-2">
                          <Thumbnail src={item.thumbnail} size="small" />

                          <span>{item.title}</span>
                          {item.variant_sku && (
                            <span className="text-ui-fg-muted">
                              {item.variant_sku}
                            </span>
                          )}
                        </div>
                      </DropdownMenu.RadioItem>
                    ))}
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu>
              <div className="flex shrink-0 items-center gap-x-2">
                <Kbd>⌘ ↵</Kbd>
                <Button size="small" type="submit" isLoading={create.isPending}>
                  Send
                  <PaperPlane />
                </Button>
              </div>
            </div>
          </div>
          {errors.text?.message && (
            <Text size="xsmall" className="text-ui-fg-error">
              {errors.text.message}
            </Text>
          )}
        </KeyboundForm>
      )}
    </Container>
  );
};
