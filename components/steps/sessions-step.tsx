"use client"

import { useEffect, useState } from "react"
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { usePlan } from "@/components/plan-provider"
import { ExerciseFrame } from "@/components/exercise-frame"
import { DosagePanel } from "@/components/dosage-panel"
import { QrCapacity } from "@/components/qr-capacity"
import { Badge } from "@/components/kit"
import { UiIcon } from "@/components/ui-icon"
import { SESSION_IDS } from "@/lib/exercises"
import { doseParts, exerciseOf, itemName, itemVariantLabel } from "@/lib/format"
import { itemsOfSession } from "@/lib/programReducer"
import { S } from "@/lib/strings.pl"
import type { ProgramItem } from "@/lib/types"
import { cn } from "@/lib/utils"

function ItemRow({ item, selected, onSelect }: { item: ProgramItem; selected: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const ex = exerciseOf(item)
  const dose = doseParts(item.dosage, false)
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex items-stretch gap-2", isDragging && "relative z-10 opacity-80")}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={S.sessions.dragHandle}
        className="flex w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted active:cursor-grabbing"
      >
        <UiIcon name="przeciagnij" className="size-5" />
      </button>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          "flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-lg border bg-card px-3 py-2 text-left transition-colors",
          selected ? "border-primary bg-accent ring-2 ring-primary/30" : "border-border hover:border-primary/40 hover:bg-muted",
        )}
      >
        <span className="w-20 shrink-0">
          {ex ? (
            <ExerciseFrame exercise={ex} side={item.kind === "library" ? item.side : null} frame="a" loading="lazy" />
          ) : (
            <span className="flex aspect-[8/5] items-center justify-center rounded-lg border border-dashed border-primary/40 text-primary">
              <UiIcon name="dodaj" className="size-5" />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-foreground">{itemName(item)}</span>
          <span className="block truncate text-xs text-muted-foreground">{itemVariantLabel(item)}</span>
          {dose.length > 0 ? (
            <span className="mt-0.5 block truncate text-xs text-foreground">{dose.join(" · ")}</span>
          ) : (
            <span className="mt-0.5 block truncate text-xs italic text-muted-foreground">{S.sessions.noDosage}</span>
          )}
        </span>
      </button>
    </li>
  )
}

export function SessionsStep() {
  const { plan, dispatch } = usePlan()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const selected = plan.items.find((it) => it.id === selectedId) ?? null

  useEffect(() => {
    if (!selectedId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [selectedId])

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) {
      dispatch({ type: "REORDER", activeId: String(e.active.id), overId: String(e.over.id) })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{S.sessions.heading}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{S.sessions.subheading}</p>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="flex flex-col gap-3">
          <QrCapacity />
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            {SESSION_IDS.map((session) => {
              const items = itemsOfSession(plan, session)
              return (
                <section key={session} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <h3 className="mr-auto text-base font-semibold text-card-foreground">{S.sessions.names[session]}</h3>
                    <span className="text-sm tabular-nums text-muted-foreground">{plan.sessionTimes[session]}</span>
                    <Badge tone={items.length > 0 ? "primary" : "outline"}>{S.sessions.count(items.length)}</Badge>
                  </div>
                  {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
                      {S.sessions.empty}
                    </p>
                  ) : (
                    <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                      <ol className="flex flex-col gap-2">
                        {items.map((item) => (
                          <ItemRow
                            key={item.id}
                            item={item}
                            selected={item.id === selectedId}
                            onSelect={() => setSelectedId((cur) => (cur === item.id ? null : item.id))}
                          />
                        ))}
                      </ol>
                    </SortableContext>
                  )}
                </section>
              )
            })}
          </DndContext>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div
            className={cn(
              "rounded-xl border bg-card p-4 shadow-sm transition-colors lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:overscroll-contain",
              selected ? "border-primary/40 ring-1 ring-primary/15" : "border-border",
            )}
          >
            {selected ? (
              <DosagePanel item={selected} onClose={() => setSelectedId(null)} />
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">{S.sessions.sidePanelHint}</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
