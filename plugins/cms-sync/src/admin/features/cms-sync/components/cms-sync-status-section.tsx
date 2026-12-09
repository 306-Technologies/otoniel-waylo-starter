import { ArrowPath } from "@medusajs/icons"
import {
  Badge,
  Button,
  Container,
  Heading,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { ITEM_STATUS_LABELS, RUN_STATUS_LABELS, runProgress } from "../labels"
import { useStartCmsSyncRun } from "../mutations"
import { useCmsSyncStatus } from "../queries"
import type { CmsSyncItemStatus } from "../types"

const COUNT_ORDER: CmsSyncItemStatus[] = [
  "pending",
  "retrying",
  "synced",
  "failed",
]

export const CmsSyncStatusSection = () => {
  const { data, isLoading, isError } = useCmsSyncStatus()
  const start = useStartCmsSyncRun()
  const prompt = usePrompt()
  const status = data?.status
  const running = status?.run?.status === "running"

  const onStart = async () => {
    const confirmed = await prompt({
      title: "Run a full sync?",
      description:
        "Resends the whole catalog and archives CMS records deleted here; editor content is kept.",
      confirmText: "Run full sync",
      cancelText: "Cancel",
    })
    if (!confirmed) return
    try {
      await start.mutateAsync()
      toast.success("Full sync started")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't start full sync",
      )
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h1">CMS sync</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Sync products, categories and collections to the CMS.
          </Text>
        </div>
        <Button
          size="small"
          variant="secondary"
          onClick={onStart}
          isLoading={start.isPending}
          disabled={!status?.configured || running}
        >
          <ArrowPath />
          Run full sync
        </Button>
      </div>

      {isError && (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            Couldn't load sync status.
          </Text>
        </div>
      )}

      {status && !status.configured && (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Sync is off. No CMS address is set.
          </Text>
        </div>
      )}

      {status && (
        <div className="grid grid-cols-4 gap-4 px-6 py-4">
          {COUNT_ORDER.map((key) => (
            <div key={key} className="flex flex-col gap-1">
              <Text size="small" className="text-ui-fg-subtle">
                {ITEM_STATUS_LABELS[key].label}
              </Text>
              <Text size="large" weight="plus">
                {status.counts[key]}
              </Text>
            </div>
          ))}
        </div>
      )}

      {!isLoading && status && (
        <div className="flex flex-col gap-1 px-6 py-4">
          <Text size="small" weight="plus">
            Last full sync
          </Text>
          {status.run ? (
            <>
              <div className="flex items-center gap-2">
                <Badge
                  size="2xsmall"
                  color={RUN_STATUS_LABELS[status.run.status].color}
                >
                  {RUN_STATUS_LABELS[status.run.status].label}
                </Badge>
                <Text size="small">{runProgress(status.run)}</Text>
              </div>
              <Text size="xsmall" className="text-ui-fg-subtle">
                Started {formatDateAndTime(status.run.started_at)}
                {status.run.finished_at &&
                  `, finished ${formatDateAndTime(status.run.finished_at)}`}
              </Text>
              {status.run.last_error && (
                <Text size="xsmall" className="text-ui-fg-error">
                  {status.run.last_error}
                </Text>
              )}
            </>
          ) : (
            <Text size="small" className="text-ui-fg-subtle">
              None yet
            </Text>
          )}
        </div>
      )}
    </Container>
  )
}
