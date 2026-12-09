import { Select, Text } from "@medusajs/ui"
import { ACCESS_LEVEL_LABELS } from "../levels"
import type { AccessAreaSummary, AccessLevel } from "../types"

const LEVELS: AccessLevel[] = ["none", "view", "edit", "full"]

const isLevel = (value: string): value is AccessLevel =>
  LEVELS.some((level) => level === value)

const LevelSelect = ({
  levels,
  value,
  onChange,
  placeholder,
}: {
  levels: AccessLevel[]
  value?: AccessLevel
  onChange: (level: AccessLevel) => void
  placeholder?: string
}) => (
  <Select
    size="small"
    value={value}
    onValueChange={(next) => isLevel(next) && onChange(next)}
  >
    <Select.Trigger className="w-[160px]">
      <Select.Value placeholder={placeholder} />
    </Select.Trigger>
    <Select.Content>
      {levels.map((level) => (
        <Select.Item key={level} value={level}>
          {ACCESS_LEVEL_LABELS[level]}
        </Select.Item>
      ))}
    </Select.Content>
  </Select>
)

const clampLevel = (area: AccessAreaSummary, level: AccessLevel): AccessLevel =>
  area.levels.includes(level) ? level : area.levels[area.levels.length - 1]

export const PermissionMatrix = ({
  groups,
  areas,
  value,
  onChange,
}: {
  groups: string[]
  areas: AccessAreaSummary[]
  value: Record<string, AccessLevel>
  onChange: (value: Record<string, AccessLevel>) => void
}) => (
  <div className="flex flex-col gap-y-4">
    {groups.map((group) => {
      const groupAreas = areas.filter((area) => area.group === group)
      if (!groupAreas.length) {
        return null
      }
      const groupLevels = LEVELS.filter((level) =>
        groupAreas.some((area) => area.levels.includes(level))
      )
      const current = new Set(groupAreas.map((area) => value[area.key] ?? "none"))
      const shared = current.size === 1 ? [...current][0] : undefined

      return (
        <div
          key={group}
          className="shadow-elevation-card-rest bg-ui-bg-component divide-y overflow-hidden rounded-lg"
        >
          <div className="bg-ui-bg-subtle flex items-center justify-between px-4 py-3">
            <Text size="small" weight="plus">
              {group}
            </Text>
            <div className="flex items-center gap-x-2">
              <Text size="xsmall" className="text-ui-fg-subtle">
                Set all
              </Text>
              <LevelSelect
                levels={groupLevels}
                value={shared}
                placeholder="Mixed"
                onChange={(level) =>
                  onChange({
                    ...value,
                    ...Object.fromEntries(
                      groupAreas.map((area) => [area.key, clampLevel(area, level)])
                    ),
                  })
                }
              />
            </div>
          </div>
          {groupAreas.map((area) => (
            <div
              key={area.key}
              className="flex items-center justify-between gap-x-4 px-4 py-3"
            >
              <div className="flex min-w-0 flex-col">
                <Text size="small" weight="plus">
                  {area.label}
                </Text>
                <Text size="xsmall" className="text-ui-fg-subtle">
                  {area.description}
                </Text>
              </div>
              <LevelSelect
                levels={area.levels}
                value={value[area.key] ?? "none"}
                onChange={(level) => onChange({ ...value, [area.key]: level })}
              />
            </div>
          ))}
        </div>
      )
    })}
  </div>
)
