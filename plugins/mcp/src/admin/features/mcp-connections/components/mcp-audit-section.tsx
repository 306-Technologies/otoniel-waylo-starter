import { NoRecords } from "@medusajs/dashboard/components"
import { Badge, Button, Container, DatePicker, Heading, Input, Label, Table, Text } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { useState } from "react"
import { AUDIT_PAGE_SIZE } from "../api"
import { useMcpAudit } from "../queries"
import type { McpAuditEntry } from "../types"

const outcome = (entry: McpAuditEntry) => {
  if (entry.refusal_code) {
    return (
      <Badge size="2xsmall" color={entry.refusal_code === "confirmation_required" ? "orange" : "red"}>
        {entry.refusal_code}
      </Badge>
    )
  }
  if (entry.status === null) {
    return <Text size="small">OK</Text>
  }
  return (
    <Badge size="2xsmall" color={entry.status < 400 ? "green" : "red"}>
      {entry.status}
    </Badge>
  )
}

// A whole day in the browser's time zone, sent as an instant.
const dayStart = (value: Date | null) =>
  value ? new Date(value.getFullYear(), value.getMonth(), value.getDate()).toISOString() : undefined
const dayEnd = (value: Date | null) =>
  value ? new Date(value.getFullYear(), value.getMonth(), value.getDate(), 23, 59, 59, 999).toISOString() : undefined

export const McpAuditSection = () => {
  const [actorId, setActorId] = useState("")
  const [from, setFrom] = useState<Date | null>(null)
  const [to, setTo] = useState<Date | null>(null)
  const [offset, setOffset] = useState(0)
  const { data, isLoading, isError } = useMcpAudit({
    actor_id: actorId.trim() || undefined,
    created_after: dayStart(from),
    created_before: dayEnd(to),
    offset,
  })
  const count = data?.count ?? 0

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value)
    setOffset(0)
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex flex-col gap-y-1 px-6 py-4">
        <Heading level="h2">MCP calls</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Tool calls from the last 90 days.
        </Text>
      </div>
      <div className="grid grid-cols-1 gap-4 px-6 py-4 md:grid-cols-3">
        <div className="flex flex-col gap-y-1">
          <Label size="small" htmlFor="mcp-audit-actor">
            Actor ID
          </Label>
          <Input
            id="mcp-audit-actor"
            size="small"
            placeholder="user_…, cus_… or apk_…"
            value={actorId}
            onChange={(event) => resetPage(setActorId)(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-y-1">
          <Label size="small" id="mcp-audit-from">
            From
          </Label>
          <DatePicker
            aria-labelledby="mcp-audit-from"
            size="small"
            value={from}
            maxValue={to ?? undefined}
            onChange={resetPage(setFrom)}
          />
        </div>
        <div className="flex flex-col gap-y-1">
          <Label size="small" id="mcp-audit-to">
            To
          </Label>
          <DatePicker
            aria-labelledby="mcp-audit-to"
            size="small"
            value={to}
            minValue={from ?? undefined}
            onChange={resetPage(setTo)}
          />
        </div>
      </div>
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Only Super Admins can view this.
        </Text>
      )}
      {data && data.audit_entries.length === 0 && (
        <NoRecords title="No MCP calls" message="There are no MCP calls to display." />
      )}
      {data && data.audit_entries.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>When</Table.HeaderCell>
                <Table.HeaderCell>Who</Table.HeaderCell>
                <Table.HeaderCell>Tool</Table.HeaderCell>
                <Table.HeaderCell>Call</Table.HeaderCell>
                <Table.HeaderCell>Outcome</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {data.audit_entries.map((entry) => (
                <Table.Row key={entry.id}>
                  <Table.Cell className="whitespace-nowrap">{formatDateAndTime(entry.created_at)}</Table.Cell>
                  <Table.Cell>
                    <Text size="small">{entry.actor_id}</Text>
                    <Text size="xsmall" className="text-ui-fg-subtle">
                      {entry.actor_type} · /mcp/{entry.endpoint}
                    </Text>
                  </Table.Cell>
                  <Table.Cell>{entry.tool}</Table.Cell>
                  <Table.Cell className="max-w-[320px] truncate">
                    {entry.method ? `${entry.method} ${entry.path ?? ""}` : "—"}
                  </Table.Cell>
                  <Table.Cell>{outcome(entry)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </div>
      )}
      {count > AUDIT_PAGE_SIZE && (
        <div className="flex items-center justify-between px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {offset + 1}–{Math.min(offset + AUDIT_PAGE_SIZE, count)} of {count}
          </Text>
          <div className="flex gap-x-2">
            <Button
              size="small"
              variant="secondary"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - AUDIT_PAGE_SIZE))}
            >
              Previous
            </Button>
            <Button
              size="small"
              variant="secondary"
              disabled={offset + AUDIT_PAGE_SIZE >= count}
              onClick={() => setOffset(offset + AUDIT_PAGE_SIZE)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </Container>
  )
}
