"use client"

import { useEffect, useReducer } from "react"
import { ArrowLeft, Pause, Play, Repeat } from "lucide-react"
import { ExerciseFrame } from "@/components/exercise-frame"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import { doseParts, exerciseOf, itemInstruction, itemName, itemVariantLabel } from "@/lib/format"
import { TEMPO_MS, initialRhythm, rhythmReducer } from "@/lib/rhythm"
import { SHOW_SECONDARY_ANSWERS } from "@/lib/patient-config"
import type { Answer } from "@/lib/journal"
import { S } from "@/lib/strings.pl"
import type { ProgramItem } from "@/lib/types"
import { cn } from "@/lib/utils"

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
}

/**
 * Karta ćwiczenia u pacjenta (spec 6.3 i 6.4): rysunki A i B przełączane
 * w rytmie tempa, pauza i ręczne przełączanie, podpis oddechu pod właściwym
 * rysunkiem, dawkowanie, a na dole potwierdzenie.
 */
export function ExercisePlayer({
  item,
  index,
  total,
  onAnswer,
  onBack,
}: {
  item: ProgramItem
  index: number
  total: number
  onAnswer: (answer: Answer) => void
  onBack: () => void
}) {
  const ex = exerciseOf(item)
  const [rhythm, send] = useReducer(rhythmReducer, false, initialRhythm)
  const tempo = item.dosage.tempo

  // Nowa karta zaczyna od rysunku A; przy ograniczeniu ruchu stoi.
  useEffect(() => {
    send({ type: "reset", reducedMotion: prefersReducedMotion() })
  }, [item.id])

  useEffect(() => {
    if (!rhythm.playing || !ex) return
    const t = window.setInterval(() => send({ type: "tick" }), TEMPO_MS[tempo])
    return () => window.clearInterval(t)
  }, [rhythm.playing, tempo, ex])

  const d = item.dosage
  const breath = d.breath.trim()
  const instruction = itemInstruction(item)
  const cue = ex?.breathCues?.[rhythm.frame]
  const side = item.kind === "library" ? item.side : null
  const rows: [string, string][] = []
  if (d.reps) rows.push([S.dose.repsLabel, String(d.reps)])
  if (d.sets) rows.push([S.dose.setsLabel, String(d.sets)])
  if (breath) rows.push([S.dose.breathLabel, breath])
  if (d.rest) rows.push([S.dose.restLabel, `${d.rest} ${S.dosage.restUnit[d.restUnit]}`])
  rows.push([S.dose.tempoLabel, S.dosage.tempoLabels[tempo]])

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" className="min-h-12 px-3 text-base" onClick={onBack}>
            <ArrowLeft className="size-5" aria-hidden />
            {S.patient.backToToday}
          </Button>
          <span className="ml-auto text-base font-medium tabular-nums text-muted-foreground">{S.patient.exerciseOf(index + 1, total)}</span>
        </div>

        <div>
          <h2 className="text-[clamp(24px,3.4vh,34px)] font-semibold leading-tight text-foreground text-balance">{itemName(item)}</h2>
          <p className="text-base text-muted-foreground">{itemVariantLabel(item)}</p>
        </div>

        {ex ? (
          <figure className="flex flex-col gap-2">
            <div className="relative">
              {(["a", "b"] as const).map((f) => (
                <ExerciseFrame
                  key={f}
                  exercise={ex}
                  side={side}
                  frame={f}
                  loading="eager"
                  className={cn("rounded-2xl shadow-sm", f === "b" && "absolute inset-0", rhythm.frame === f ? "opacity-100" : "opacity-0")}
                />
              ))}
            </div>
            <figcaption className="flex min-h-8 items-center justify-between gap-3 text-base">
              <span className="font-medium text-foreground">{rhythm.frame === "a" ? S.patient.frameA : S.patient.frameB}</span>
              {cue && <span className="rounded-full bg-primary/10 px-3 py-0.5 font-semibold text-primary">{cue}</span>}
            </figcaption>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="min-h-14 flex-1 text-base"
                aria-pressed={!rhythm.playing}
                onClick={() => send({ type: "toggle-play" })}
              >
                {rhythm.playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
                {rhythm.playing ? S.patient.pause : S.patient.play}
              </Button>
              <Button variant="outline" className="min-h-14 flex-1 text-base" onClick={() => send({ type: "manual" })}>
                <Repeat className="size-5" aria-hidden />
                {S.patient.switchManual}
              </Button>
            </div>
          </figure>
        ) : (
          <p className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-6 text-center text-lg font-medium text-primary">
            {S.patient.customTag}
          </p>
        )}

        {instruction && <p className="text-lg leading-8 text-foreground text-pretty">{instruction}</p>}
        {ex?.safety && (
          <p className="flex items-start gap-2 rounded-xl border border-warning-border bg-warning p-3 text-base leading-6 text-warning-foreground">
            <UiIcon name="ostrzezenie" className="mt-1 size-4 shrink-0" />
            {ex.safety}
          </p>
        )}

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-muted/60 p-4 text-base">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-semibold text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
        {d.advice && (
          <p className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-base leading-7 text-foreground">
            <span className="font-semibold">{S.dose.adviceLabel}: </span>
            {d.advice}
          </p>
        )}
        <p className="sr-only">{doseParts(d).join(", ")}</p>
      </div>

      <div className="sticky bottom-0 mt-auto border-t border-border bg-card/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
          <Button className="min-h-16 w-full text-lg" onClick={() => onAnswer("wykonano")}>
            {index + 1 === total ? S.patient.nextLast : S.patient.next}
          </Button>
          {SHOW_SECONDARY_ANSWERS && (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="min-h-12 text-base" onClick={() => onAnswer("czesciowo")}>
                {S.patient.partial}
              </Button>
              <Button variant="outline" className="min-h-12 text-base" onClick={() => onAnswer("nie")}>
                {S.patient.skipped}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
