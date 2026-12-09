import { ActionMenu } from "@medusajs/dashboard/components";
import {
  ArrowPath,
  ExclamationCircle,
  MinusCircle,
  Plus,
  RocketLaunch,
  Trash,
  XCircle,
} from "@medusajs/icons";
import {
  Alert,
  Button,
  Container,
  Heading,
  Text,
  clx,
  toast,
  usePrompt,
} from "@medusajs/ui";
import type { ReactNode } from "react";
import { formatDateAndTime } from "@waylo-commerce/utils";
import { useNavigate } from "react-router-dom";
import {
  useCancelImport,
  useConfirmImport,
  useDeleteImport,
} from "../mutations";
import { guideFor } from "../platforms";
import type { Import } from "../types";
import { ImportStatusBadge } from "./status-badges";

type Tone = "green" | "blue" | "neutral" | "red";

// Medusa's tag tokens, so the colours follow light and dark mode.
const TONES: Record<Tone, { chip: string; bar: string }> = {
  green: {
    chip: "bg-ui-tag-green-bg text-ui-tag-green-icon border-ui-tag-green-border ",
    bar: "bg-ui-tag-green-icon",
  },
  blue: {
    chip: "bg-ui-tag-blue-bg text-ui-tag-blue-icon border-ui-tag-blue-border ",
    bar: "bg-ui-tag-blue-icon",
  },
  neutral: {
    chip: "bg-ui-tag-neutral-bg text-ui-tag-neutral-icon border-ui-tag-neutral-border ",
    bar: "bg-ui-tag-neutral-icon",
  },
  red: {
    chip: "bg-ui-tag-red-bg text-ui-tag-red-icon border-ui-tag-red-border ",
    bar: "bg-ui-tag-red-icon",
  },
};

type Stat = {
  label: string;
  value: number;
  tone: Tone;
  icon: ReactNode;
  hint?: string;
};

// A stat at zero drops to neutral, so the counts that matter stand out.
const StatCell = ({ label, value, tone, icon, hint }: Stat) => (
  <div className="bg-ui-bg-base flex items-start gap-x-3 px-6 py-4">
    <span
      className={clx(
        "flex size-7 shrink-0 items-center justify-center rounded-md border",
        TONES[value > 0 ? tone : "neutral"].chip,
      )}
    >
      {icon}
    </span>
    <div className="flex min-w-0 flex-row items-start justify-between w-full">
      <div>
        <Text size="small" className="text-ui-fg-subtle font-medium">
          {label}
        </Text>
        {hint && (
          <Text size="xsmall" className="text-ui-fg-muted">
            {hint}
          </Text>
        )}
      </div>
      <Heading
        level="h2"
        className={clx("tabular-nums", value === 0 && "text-ui-fg-muted")}
      >
        {value.toLocaleString()}
      </Heading>
    </div>
  </div>
);

// Progress in the stat colours once the import has started (the grey remainder is
// still to do). Before that there is no bar: a plan of all new products drew a
// full bar that read as finished.
const BreakdownBar = ({
  stats,
  total,
  title,
  aside,
  showBar,
}: {
  stats: Stat[];
  total: number;
  title: string;
  aside?: string;
  showBar: boolean;
}) => (
  <div className="flex flex-col gap-y-2 px-6 py-4">
    <div className="flex items-center justify-between">
      <Text size="small" weight="plus" className="tabular-nums">
        {title}
      </Text>
      {aside && (
        <Text size="small" className="text-ui-fg-subtle tabular-nums">
          {aside}
        </Text>
      )}
    </div>
    {showBar && (
      <div className="bg-ui-bg-component flex h-2 w-full gap-x-0.5 overflow-hidden rounded-full">
        {stats
          .filter((stat) => stat.value > 0)
          .map((stat) => (
            <div
              key={stat.label}
              title={`${stat.label}: ${stat.value.toLocaleString()}`}
              className={clx(
                "h-full transition-all duration-500",
                TONES[stat.tone].bar,
              )}
              style={{ width: `${total ? (stat.value / total) * 100 : 0}%` }}
            >
            </div>
          ))}
      </div>
    )}
  </div>
);

export const ImportSummarySection = ({
  importRecord,
}: {
  importRecord: Import;
}) => {
  const navigate = useNavigate();
  const prompt = usePrompt();
  const confirm = useConfirmImport(importRecord.id);
  const cancel = useCancelImport(importRecord.id);
  const remove = useDeleteImport(importRecord.id);
  const { status, counts } = importRecord;
  const started =
    status === "running" ||
    status === "completed" ||
    status === "canceled" ||
    status === "failed";
  const done = counts.created + counts.updated + counts.skipped + counts.failed;
  const percent = counts.total ? Math.round((done / counts.total) * 100) : 0;

  const stats: Stat[] = started
    ? [
        {
          label: "Created",
          value: counts.created,
          tone: "green",
          icon: <Plus />,
        },
        {
          label: "Updated",
          value: counts.updated,
          tone: "blue",
          icon: <ArrowPath />,
        },
        {
          label: "Skipped",
          value: counts.skipped,
          tone: "neutral",
          icon: <MinusCircle />,
        },
        {
          label: "Failed",
          value: counts.failed,
          tone: "red",
          icon: <ExclamationCircle />,
        },
      ]
    : [
        {
          label: "New products",
          value: counts.create,
          tone: "green",
          icon: <Plus />,
        },
        {
          label: "Updates",
          value: counts.update,
          tone: "blue",
          icon: <ArrowPath />,
          hint: "Matched by SKU",
        },
        {
          label: "Skipped",
          value: counts.skip,
          tone: "neutral",
          icon: <MinusCircle />,
        },
        {
          label: "Can't import",
          value: counts.error,
          tone: "red",
          icon: <ExclamationCircle />,
        },
      ];

  const run = async () => {
    const confirmed = await prompt({
      title: `Import ${(counts.create + counts.update).toLocaleString()} products?`,
      description: `${counts.create} will be created and ${counts.update} updated${counts.update > 0 ? ", replacing their current details, prices and stock" : ""}.`,
      confirmText: "Run import",
      cancelText: "Not yet",
    });
    if (!confirmed) {
      return;
    }
    try {
      await confirm.mutateAsync();
      toast.success("Import started");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't start the import",
      );
    }
  };

  const stop = async () => {
    const confirmed = await prompt({
      title: "Cancel the import?",
      description: "Products already imported are kept and the rest are skipped.",
      confirmText: "Cancel import",
      cancelText: "Keep importing",
    });
    if (confirmed) {
      await cancel
        .mutateAsync()
        .catch((error: unknown) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Couldn't cancel the import",
          ),
        );
    }
  };

  const discard = async () => {
    const confirmed = await prompt({
      title: `Delete ${importRecord.filename}?`,
      description:
        "The preview, report and file are deleted; products already imported are kept.",
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (!confirmed) {
      return;
    }
    try {
      await remove.mutateAsync();
      toast.success("Import deleted");
      navigate("/imports", { replace: true });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't delete the import",
      );
    }
  };

  return (
    <Container className="divide-y overflow-hidden p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex min-w-0 flex-col">
          <Heading className="truncate">{importRecord.filename}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            From {guideFor(importRecord.platform).label}, uploaded{" "}
            {formatDateAndTime(importRecord.created_at)}
          </Text>
        </div>
        <div className="flex items-center gap-x-2">
          <ImportStatusBadge status={status} />
          {status === "previewed" && (
            <Button size="small" onClick={run} isLoading={confirm.isPending}>
              <RocketLaunch />
              Run import
            </Button>
          )}
          <ActionMenu
            groups={[
              ...(status === "running"
                ? [
                    {
                      actions: [
                        {
                          label: "Cancel import",
                          icon: <XCircle />,
                          onClick: stop,
                        },
                      ],
                    },
                  ]
                : []),
              ...(status !== "running"
                ? [
                    {
                      actions: [
                        { label: "Delete", icon: <Trash />, onClick: discard },
                      ],
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>

      {(status === "mapping" ||
        (status === "failed" && importRecord.last_error)) && (
        <div className="px-6 py-4">
          {status === "mapping" ? (
            <Alert variant="warning">
              Map the required fields to preview the import:{" "}
              {importRecord.missing_fields.join(", ")}.
            </Alert>
          ) : (
            <Alert variant="error">{importRecord.last_error}</Alert>
          )}
        </div>
      )}

      {counts.total > 0 && (
        <BreakdownBar
          stats={stats}
          showBar={started}
          total={counts.total}
          title={
            started
              ? `${done.toLocaleString()} of ${counts.total.toLocaleString()} products`
              : `${counts.total.toLocaleString()} products in this file`
          }
          aside={
            started
              ? importRecord.finished_at
                ? `Finished ${formatDateAndTime(importRecord.finished_at)}`
                : `${percent}%`
              : undefined
          }
        />
      )}

      {/* 1px gaps over the border colour draw each inner line exactly once. */}
      <div className="bg-ui-border-base grid grid-cols-2 gap-px xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCell key={stat.label} {...stat} />
        ))}
      </div>
    </Container>
  );
};
