import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { DotsSix } from "@medusajs/icons"
import { clx, Text } from "@medusajs/ui"
import type { ReactNode } from "react"

export type SortableListProps<T> = {
  items: T[]
  getId: (item: T) => string
  /** The row's content, after the drag handle and position number. */
  renderItem: (item: T, index: number) => ReactNode
  onChange: (items: T[]) => void
  /** Accessible name of each row's drag handle, e.g. "Move Eco fee". */
  handleLabel: (item: T) => string
}

const Row = ({ id, index, label, children }: { id: string; index: number; label: string; children: ReactNode }) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={clx(
        "bg-ui-bg-base flex items-center gap-x-3 rounded-lg border px-3 py-2",
        isDragging && "shadow-elevation-flyout relative z-10",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        aria-label={label}
        className="text-ui-fg-muted hover:text-ui-fg-subtle cursor-grab rounded-md p-1 outline-none focus-visible:shadow-borders-focus"
        {...attributes}
        {...listeners}
      >
        <DotsSix />
      </button>
      <Text size="small" weight="plus" className="text-ui-fg-muted w-5">
        {index + 1}
      </Text>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  )
}

/**
 * A vertical list the user reorders by dragging a handle, or with the keyboard
 * (focus the handle, Space to pick up, arrow keys to move, Space to drop).
 */
export const SortableList = <T,>({ items, getId, renderItem, onChange, handleLabel }: SortableListProps<T>) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return
    }
    const from = items.findIndex((item) => getId(item) === active.id)
    const to = items.findIndex((item) => getId(item) === over.id)
    if (from !== -1 && to !== -1) {
      onChange(arrayMove(items, from, to))
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map(getId)} strategy={verticalListSortingStrategy}>
        <ol className="flex flex-col gap-y-2">
          {items.map((item, index) => (
            <Row key={getId(item)} id={getId(item)} index={index} label={handleLabel(item)}>
              {renderItem(item, index)}
            </Row>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}
