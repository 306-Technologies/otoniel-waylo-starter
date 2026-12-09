import { PageHeader } from "@waylo-commerce/admin-ui"
import { Button, Container, Input, Label, Switch, Text, toast, usePrompt } from "@medusajs/ui"
import { useState } from "react"
import { useUpdateMcpSettings } from "../mutations"
import { useMcpSettings } from "../queries"

export const McpSettingsSection = () => {
  const { data, isLoading, isError } = useMcpSettings()
  const update = useUpdateMcpSettings()
  const prompt = usePrompt()
  const allowWrites = data?.settings.allow_writes ?? false
  const savedKey = data?.settings.store_publishable_key ?? ""
  const [draftKey, setDraftKey] = useState<string | undefined>(undefined)
  const storeKey = draftKey ?? savedKey
  const keyValid = storeKey === "" || /^pk_[A-Za-z0-9]+$/.test(storeKey.trim())

  const saveStoreKey = async () => {
    try {
      await update.mutateAsync({
        allow_writes: allowWrites,
        store_publishable_key: storeKey.trim() || null,
      })
      setDraftKey(undefined)
      toast.success("The MCP store key was saved")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the key")
    }
  }

  const toggle = async (next: boolean) => {
    if (next) {
      const confirmed = await prompt({
        title: "Allow secret API keys to make changes through MCP?",
        description:
          "Key clients can create and edit companies, customers and draft products, add categories, tags and types, and delete addresses. Everything else stays read-only.",
        confirmText: "Allow changes",
        cancelText: "Cancel",
      })
      if (!confirmed) {
        return
      }
    }

    try {
      await update.mutateAsync({ allow_writes: next })
      toast.success(next ? "API key clients can now make changes" : "API key clients are read-only")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't change the setting")
    }
  }

  return (
    <Container className="divide-y p-0">
      <PageHeader
        title="MCP server"
        description="Connect AI clients to your store."
      />
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load MCP settings.
        </Text>
      )}
      {data && (
        <div className="flex items-start justify-between gap-x-4 px-6 py-4">
          <div className="flex flex-col gap-y-1">
            <Label htmlFor="mcp-allow-writes" size="small" weight="plus">
              Allow changes with a secret API key
            </Label>
            <Text size="small" className="text-ui-fg-subtle">
              When off, key clients can only read.
            </Text>
          </div>
          <Switch
            id="mcp-allow-writes"
            checked={allowWrites}
            disabled={update.isPending}
            onCheckedChange={toggle}
          />
        </div>
      )}
      {data && (
        <div className="flex flex-col gap-y-2 px-6 py-4">
          <Label htmlFor="mcp-store-key" size="small" weight="plus">
            Store key for buyers
          </Label>
          <Text size="small" className="text-ui-fg-subtle">
            Sets the sales channel buyers see.
          </Text>
          <div className="flex gap-x-2">
            <Input
              id="mcp-store-key"
              size="small"
              placeholder="pk_…"
              value={storeKey}
              onChange={(event) => setDraftKey(event.target.value)}
              aria-invalid={!keyValid}
            />
            <Button
              size="small"
              variant="secondary"
              disabled={!keyValid || storeKey.trim() === savedKey || update.isPending}
              onClick={saveStoreKey}
            >
              Save
            </Button>
          </div>
        </div>
      )}
    </Container>
  )
}
