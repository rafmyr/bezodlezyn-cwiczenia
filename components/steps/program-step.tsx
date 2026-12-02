"use client"

import { useMemo, useState } from "react"
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { Library, Search, X } from "lucide-react"
import { usePlan } from "@/components/plan-provider"
import { ExerciseFrame } from "@/components/exercise-frame"
import { Modal } from "@/components/modal"
import { Badge, TextInput } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import {
  FILTER_KEYS,
  FILTER_VALUES,
  LIBRARY,
  SCHEMES,
  emptyFilters,
  filterLibrary,
  latestExercise,
  type ActiveFilters,
  type FilterKey,
} from "@/lib/exercises"
import { itemName } from "@/lib/format"
import { S } from "@/lib/strings.pl"
import type { ExerciseDef } from "@/lib/types"
import { cn } from "@/lib/utils"

function LibraryTile({
  exercise,
  count,
  onAdd,
  onPreview,
}: {
  exercise: ExerciseDef
  count: number
  onAdd: () => void
  onPreview: () => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lib-${exercise.id}`,
    data: { exerciseId: exercise.id },
  })
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      type="button"
      aria-label={S.library.tileAdd(exercise.name)}
      title={exercise.name}
      onMouseEnter={onPreview}
      onFocus={onPreview}
      onClick={onAdd}
      className={cn(
        "relative flex min-w-0 touch-none flex-col gap-1.5 rounded-lg border border-border bg-background p-1.5 text-left text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring",
        "cursor-grab hover:border-primary/40 hover:bg-accent active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
    >
      <ExerciseFrame exercise={exercise} side={null} frame="a" loading="lazy" className="pointer-events-none" />
      <span className="flex items-start gap-1.5 px-0.5 text-sm font-medium leading-tight [overflow-wrap:anywhere]">
        <UiIcon name="dodaj" className="mt-px size-4 shrink-0 text-primary" />
        {exercise.name}
      </span>
      <span className="flex flex-wrap gap-1 px-0.5 pb-0.5">
        {exercise.filters.kind.map((k) => (
          <span key={k} className="rounded bg-muted px-1.5 text-xs text-muted-foreground">
            {S.filters.labels.kind[k]}
          </span>
        ))}
      </span>
      {count > 0 && (
        <span className="absolute top-2.5 right-2.5 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
          {S.library.inProgram(count)}
        </span>
      )}
    </button>
  )
}

function FilterGroup({
  name,
  values,
  active,
  onToggle,
}: {
  name: FilterKey
  values: readonly string[]
  active: string[]
  onToggle: (v: string) => void
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-xs font-medium text-foreground">{S.filters.groups[name]}</legend>
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => {
          const on = active.includes(v)
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(v)}
              className={cn(
                "min-h-9 rounded-full border px-3 text-sm transition-colors",
                on
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted",
              )}
            >
              {S.filters.labels[name][v]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function ProgramDrop({ onScheme, onCustom }: { onScheme: () => void; onCustom: () => void }) {
  const { plan } = usePlan()
  const { setNodeRef, isOver } = useDroppable({ id: "program-drop" })
  return (
    <div className="flex flex-col gap-3">
      <header className="flex flex-col gap-2 rounded-lg bg-muted p-3 text-foreground">
        <div className="flex items-center gap-2">
          <h3 className="mr-auto text-base font-semibold">{S.library.programTitle}</h3>
          <Badge tone={plan.items.length > 0 ? "primary" : "muted"}>{S.sessions.count(plan.items.length)}</Badge>
        </div>
      </header>
      <div className="flex flex-col gap-2">
        <Button variant="outline" className="min-h-11 justify-start" onClick={onScheme}>
          <UiIcon name="rotacja" />
          {S.library.schemeAction}
        </Button>
        <Button variant="outline" className="min-h-11 justify-start" onClick={onCustom}>
          <UiIcon name="dodaj" />
          {S.library.customAction}
        </Button>
      </div>
      <ol
        ref={setNodeRef}
        className={cn(
          "flex min-h-32 flex-col gap-1.5 rounded-lg border border-dashed p-2 transition-colors",
          isOver ? "border-primary bg-accent" : "border-border",
        )}
      >
        {plan.items.length === 0 ? (
          <li className="p-2 text-sm leading-5 text-muted-foreground">
            {isOver ? S.library.dropHere : S.library.programEmpty}
          </li>
        ) : (
          plan.items.map((it, i) => (
            <li key={it.id} className="flex items-center gap-2 rounded-md bg-background px-2 py-1.5 text-sm">
              <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
              <span className="min-w-0 flex-1 truncate text-foreground">{itemName(it)}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{S.sessions.short[it.session]}</span>
            </li>
          ))
        )}
      </ol>
    </div>
  )
}

export function ProgramStep() {
  const { plan, dispatch, showToast, undo } = usePlan()
  const [filters, setFilters] = useState<ActiveFilters>(emptyFilters)
  const [query, setQuery] = useState("")
  const [schemesOpen, setSchemesOpen] = useState(false)
  const [preview, setPreview] = useState<ExerciseDef>(LIBRARY[0])
  const [dragId, setDragId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const shown = useMemo(() => filterLibrary(LIBRARY, filters, query), [filters, query])
  const anyFilter = query !== "" || FILTER_KEYS.some((k) => filters[k].length > 0)
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const it of plan.items) if (it.kind === "library") m.set(it.exerciseId, (m.get(it.exerciseId) ?? 0) + 1)
    return m
  }, [plan.items])

  const toggle = (key: FilterKey, v: string) =>
    setFilters((f) => ({ ...f, [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] }))

  const add = (ex: ExerciseDef) => {
    dispatch({ type: "ADD_EXERCISE", exerciseId: ex.id })
    showToast({ message: S.library.added(ex.name) })
  }

  const onDragEnd = (e: DragEndEvent) => {
    setDragId(null)
    const id = e.active.data.current?.exerciseId as string | undefined
    const ex = id ? latestExercise(id) : undefined
    if (ex && e.over?.id === "program-drop") add(ex)
  }

  // Rodzaj wózka ma sens tylko przy miejscu "wózek" (spec 3.2).
  const groups = FILTER_KEYS.filter((k) => k !== "wheelchair" || filters.place.includes("wozek"))

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={(e) => setDragId((e.active.data.current?.exerciseId as string) ?? null)}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragId(null)}
    >
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">{S.library.heading}</h2>
          <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground">{S.library.subheading}</p>
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-3">
            <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-56 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <TextInput
                    aria-label={S.filters.search}
                    placeholder={S.filters.searchPlaceholder}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Badge tone="muted">{S.filters.count(shown.length)}</Badge>
                {anyFilter && (
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    onClick={() => {
                      setFilters(emptyFilters())
                      setQuery("")
                    }}
                  >
                    <X className="size-4" aria-hidden />
                    {S.filters.clear}
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
                {groups.map((k) => (
                  <FilterGroup key={k} name={k} values={FILTER_VALUES[k]} active={filters[k]} onToggle={(v) => toggle(k, v)} />
                ))}
              </div>
            </section>

            {shown.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                {S.filters.none}
              </p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2">
                {shown.map((ex) => (
                  <LibraryTile
                    key={ex.id}
                    exercise={ex}
                    count={counts.get(ex.id) ?? 0}
                    onAdd={() => add(ex)}
                    onPreview={() => setPreview(ex)}
                  />
                ))}
              </div>
            )}
          </div>

          <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
              <figure className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-foreground">
                  <Library className="size-5 shrink-0" aria-hidden />
                  <figcaption className="text-sm font-semibold">{preview.name}</figcaption>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <ExerciseFrame exercise={preview} side={null} frame="a" />
                  <ExerciseFrame exercise={preview} side={null} frame="b" />
                </div>
              </figure>
              <ProgramDrop
                onScheme={() => setSchemesOpen(true)}
                onCustom={() => {
                  dispatch({ type: "ADD_CUSTOM" })
                  showToast({ message: S.library.customAdded })
                }}
              />
            </div>
          </aside>
        </div>
      </div>

      <Modal
        open={schemesOpen}
        onClose={() => setSchemesOpen(false)}
        title={S.library.schemeTitle}
        description={S.library.schemeBody}
        footer={
          <Button variant="ghost" className="min-h-11 px-4" onClick={() => setSchemesOpen(false)}>
            {S.toolbar.close}
          </Button>
        }
      >
        <ul className="flex flex-col gap-2">
          {SCHEMES.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{s.name}</p>
                <p className="text-xs text-muted-foreground">
                  {S.library.schemeCount(s.items.length)}:{" "}
                  {s.items.map((it) => latestExercise(it.exerciseId)?.id ?? it.exerciseId).join(", ")}
                </p>
              </div>
              <Button
                className="min-h-11 px-4"
                onClick={() => {
                  dispatch({ type: "INSERT_SCHEME", schemeId: s.id })
                  setSchemesOpen(false)
                  showToast({ message: S.library.schemeInserted(s.name), actionLabel: S.undo.action, onAction: undo })
                }}
              >
                {S.library.schemeInsert}
              </Button>
            </li>
          ))}
        </ul>
      </Modal>

      <DragOverlay>
        {dragId ? (
          <div className="flex items-center gap-2 rounded-lg border border-primary bg-card px-3 py-2 shadow-lg">
            <UiIcon name="dodaj" className="size-4 text-primary" />
            <span className="text-sm font-medium text-foreground">{latestExercise(dragId)?.name}</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
