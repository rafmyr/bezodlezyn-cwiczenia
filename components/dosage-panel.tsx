"use client"

import { usePlan } from "@/components/plan-provider"
import { ExerciseFrame } from "@/components/exercise-frame"
import { NativeSelect, Segmented, TextArea, TextInput } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import { SESSION_IDS } from "@/lib/exercises"
import { exerciseOf, itemInstruction, itemName } from "@/lib/format"
import { ADVICE_MAX, BREATH_MAX, DESCRIPTION_MAX, NAME_MAX } from "@/lib/programSchema"
import { S } from "@/lib/strings.pl"
import type { Dosage, ProgramItem, Side } from "@/lib/types"

const CUSTOM = "__wlasny__"

/** Licznik z przyciskami - i + (wzór: czas trwania w panelu przedziału Karty). Puste = nie podano. */
function Stepper({
  label,
  value,
  onChange,
  max,
}: {
  label: string
  value: number | null
  onChange: (v: number | null) => void
  max: number
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-foreground">{label}</p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="size-11 shrink-0 p-0 text-lg"
          aria-label={S.dosage.decrease(label)}
          disabled={value === null}
          onClick={() => onChange(value === null || value <= 1 ? null : value - 1)}
        >
          −
        </Button>
        <span className="flex-1 rounded-lg border border-border bg-muted py-2 text-center text-sm font-medium tabular-nums text-foreground">
          {value ?? S.dosage.clearValue}
        </span>
        <Button
          variant="outline"
          className="size-11 shrink-0 p-0 text-lg"
          aria-label={S.dosage.increase(label)}
          disabled={value !== null && value >= max}
          onClick={() => onChange(value === null ? 1 : value + 1)}
        >
          +
        </Button>
      </div>
    </div>
  )
}

/**
 * Panel dawkowania jednej pozycji programu (wzór: panel edycji przedziału
 * w Karcie). Zmiany zapisują się od razu.
 */
export function DosagePanel({ item, onClose }: { item: ProgramItem; onClose: () => void }) {
  const { dispatch, showToast, undo } = usePlan()
  const ex = exerciseOf(item)
  const d = item.dosage
  const setDose = (patch: Partial<Dosage>) => dispatch({ type: "UPDATE_ITEM", itemId: item.id, patch: { dosage: patch } })
  const presets = S.breathPresets as readonly string[]
  const breathMode = d.breath === "" ? "" : presets.includes(d.breath) ? d.breath : CUSTOM

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-lg bg-accent p-3 text-accent-foreground">
        <div className="min-w-0">
          <h3 className="text-base font-semibold">{S.dosage.title}</h3>
          <p className="truncate text-sm font-medium">{itemName(item)}</p>
        </div>
        <Button size="sm" className="min-h-11 shrink-0" onClick={onClose}>
          <UiIcon name="gotowe" />
          {S.dosage.back}
        </Button>
      </div>
      <p className="text-sm leading-5 text-muted-foreground">{S.dosage.autosaveHint}</p>

      {ex && item.kind === "library" && (
        <div className="grid grid-cols-2 gap-2">
          <ExerciseFrame exercise={ex} side={item.side} frame="a" />
          <ExerciseFrame exercise={ex} side={item.side} frame="b" />
        </div>
      )}

      {item.kind === "custom" && (
        <>
          <div>
            <label htmlFor="custom-name" className="mb-1.5 block text-xs font-medium text-foreground">
              {S.dosage.customName}
            </label>
            <TextInput
              id="custom-name"
              value={item.name}
              maxLength={NAME_MAX}
              onChange={(e) => dispatch({ type: "UPDATE_ITEM", itemId: item.id, patch: { name: e.target.value } })}
            />
          </div>
          <div>
            <label htmlFor="custom-desc" className="mb-1.5 block text-xs font-medium text-foreground">
              {S.dosage.customDescription}
            </label>
            <TextArea
              id="custom-desc"
              value={item.description}
              maxLength={DESCRIPTION_MAX}
              onChange={(e) => dispatch({ type: "UPDATE_ITEM", itemId: item.id, patch: { description: e.target.value } })}
            />
          </div>
        </>
      )}

      {item.kind === "library" && ex && (
        <>
          <p className="rounded-lg bg-muted/60 p-2.5 text-[13px] leading-5 text-muted-foreground">
            <span className="font-medium text-foreground">{S.dosage.instruction}: </span>
            {itemInstruction(item)}
          </p>
          {ex.variants.length > 1 && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-foreground">{S.dosage.variant}</p>
              <Segmented
                compact
                ariaLabel={S.dosage.variant}
                value={item.variant}
                onChange={(v) => dispatch({ type: "UPDATE_ITEM", itemId: item.id, patch: { variant: v } })}
                options={ex.variants.map((v) => ({ value: v.kind, label: S.filters.labels.kind[v.kind] }))}
              />
            </div>
          )}
          {ex.filters.side.length > 1 && item.side !== null && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-foreground">{S.dosage.side}</p>
              <Segmented<Side>
                compact
                ariaLabel={S.dosage.side}
                value={item.side}
                onChange={(v) => dispatch({ type: "UPDATE_ITEM", itemId: item.id, patch: { side: v } })}
                options={ex.filters.side.map((s) => ({ value: s, label: S.filters.labels.side[s] }))}
              />
            </div>
          )}
        </>
      )}

      <div>
        <p className="mb-1.5 text-xs font-medium text-foreground">{S.dosage.session}</p>
        <Segmented
          compact
          ariaLabel={S.dosage.session}
          value={item.session}
          onChange={(v) => dispatch({ type: "MOVE_ITEM", itemId: item.id, session: v })}
          options={SESSION_IDS.map((s) => ({ value: s, label: S.sessions.short[s] }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stepper label={S.dosage.reps} value={d.reps} max={999} onChange={(v) => setDose({ reps: v })} />
        <Stepper label={S.dosage.sets} value={d.sets} max={99} onChange={(v) => setDose({ sets: v })} />
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-foreground">{S.dosage.tempo}</p>
        <Segmented
          compact
          ariaLabel={S.dosage.tempo}
          value={d.tempo}
          onChange={(v) => setDose({ tempo: v })}
          options={(["wolno", "srednio", "szybko"] as const).map((t) => ({ value: t, label: S.dosage.tempoLabels[t] }))}
        />
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-foreground">{S.dosage.rest}</p>
        <div className="flex items-center gap-2">
          <TextInput
            type="number"
            inputMode="numeric"
            min={1}
            max={999}
            aria-label={S.dosage.rest}
            className="w-24"
            value={d.rest ?? ""}
            onChange={(e) => {
              const n = Math.round(Number(e.target.value))
              setDose({ rest: e.target.value === "" || !Number.isFinite(n) || n < 1 ? null : Math.min(999, n) })
            }}
          />
          <Segmented
            compact
            ariaLabel={S.dosage.rest}
            value={d.restUnit}
            onChange={(v) => setDose({ restUnit: v })}
            options={(["s", "min"] as const).map((u) => ({ value: u, label: S.dosage.restUnit[u] }))}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="breath" className="text-xs font-medium text-foreground">
          {S.dosage.breath}
        </label>
        <NativeSelect
          id="breath"
          value={breathMode}
          onChange={(e) => setDose({ breath: e.target.value === CUSTOM ? " " : e.target.value })}
        >
          <option value="">{S.dosage.breathNone}</option>
          {presets.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
          <option value={CUSTOM}>{S.dosage.breathCustom}</option>
        </NativeSelect>
        {breathMode === CUSTOM && (
          <TextInput
            aria-label={S.dosage.breathCustomLabel}
            value={d.breath.trimStart()}
            maxLength={BREATH_MAX}
            onChange={(e) => setDose({ breath: e.target.value === "" ? " " : e.target.value })}
          />
        )}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="advice" className="text-xs font-medium text-foreground">
            {S.dosage.advice}
          </label>
          <span className="text-xs tabular-nums text-muted-foreground">{S.dosage.count(d.advice.length, ADVICE_MAX)}</span>
        </div>
        <TextArea
          id="advice"
          className="min-h-20"
          value={d.advice}
          maxLength={ADVICE_MAX}
          placeholder={S.dosage.advicePlaceholder}
          onChange={(e) => setDose({ advice: e.target.value })}
        />
      </div>

      <div className="flex border-t border-border pt-3">
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            dispatch({ type: "REMOVE_ITEM", itemId: item.id })
            onClose()
            showToast({ message: S.dosage.removed, actionLabel: S.undo.action, onAction: undo })
          }}
        >
          <UiIcon name="usun" className="size-4" />
          {S.dosage.remove}
        </Button>
      </div>
    </div>
  )
}
