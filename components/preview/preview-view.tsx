"use client"

import { usePlan } from "@/components/plan-provider"
import { ExerciseFrame } from "@/components/exercise-frame"
import { PrintFooter } from "@/components/preview/print-footer"
import { ScaledPage } from "@/components/preview/scaled-page"
import { ShareQrBlock } from "@/components/preview/share-qr-block"
import { SheetHeader } from "@/components/preview/sheet-header"
import { Badge, Checkbox } from "@/components/kit"
import { doseParts, exerciseOf, itemInstruction, itemName, itemVariantLabel } from "@/lib/format"
import { sessionsOfProgram } from "@/lib/journal"
import { S } from "@/lib/strings.pl"
import type { Program, ProgramItem } from "@/lib/types"

/** Ile kart ćwiczeń mieści się na jednej stronie A4. */
const CARDS_PER_PAGE = 2

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <ScaledPage orientation="portrait" fit>
      <div className="print-page portrait flex flex-col">{children}</div>
    </ScaledPage>
  )
}

function SchedulePage({ plan, total }: { plan: Program; total: number }) {
  const sessions = sessionsOfProgram(plan)
  return (
    <>
      <SheetHeader plan={plan} title={S.print.title} />
      <table className="w-full border-collapse text-[11px] text-black">
        <thead>
          <tr className="bg-neutral-200">
            <th className="w-[22%] border border-black px-2 py-1 text-left">{S.print.session}</th>
            <th className="w-[12%] border border-black px-2 py-1 text-left">{S.print.time}</th>
            <th className="border border-black px-2 py-1 text-left">{S.print.exercises}</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.session} className="align-top">
              <td className="border border-black px-2 py-1.5 font-semibold">{S.sessions.names[s.session]}</td>
              <td className="border border-black px-2 py-1.5 tabular-nums">{s.time}</td>
              <td className="border border-black px-2 py-1.5">
                <ol className="list-decimal pl-4">
                  {s.items.map((it) => (
                    <li key={it.id}>
                      <span className="font-semibold">{itemName(it)}</span>
                      {doseParts(it.dosage, false).length > 0 && <span> · {doseParts(it.dosage, false).join(", ")}</span>}
                    </li>
                  ))}
                </ol>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ShareQrBlock plan={plan} />
      <PrintFooter page={1} total={total} />
    </>
  )
}

function PrintCard({ item }: { item: ProgramItem }) {
  const ex = exerciseOf(item)
  const instruction = itemInstruction(item)
  const breath = item.dosage.breath.trim()
  return (
    <section className="flex flex-col gap-2 border border-black p-3 text-black">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[14px] font-bold">{itemName(item)}</h2>
        <span className="text-[10px] italic">{itemVariantLabel(item)}</span>
      </div>
      {ex && item.kind === "library" ? (
        <div className="grid grid-cols-2 gap-3">
          {(["a", "b"] as const).map((f) => (
            <figure key={f}>
              <ExerciseFrame exercise={ex} side={item.side} frame={f} loading="eager" className="rounded-none border-black" />
              <figcaption className="mt-0.5 text-[9px]">
                {f === "a" ? S.print.frameA : S.print.frameB}
                {ex.breathCues?.[f] ? ` · ${ex.breathCues[f]}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : null}
      {instruction && <p className="text-[11px] leading-snug">{instruction}</p>}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[10.5px]">
        {item.dosage.reps && (<><dt className="font-semibold">{S.dose.repsLabel}</dt><dd>{item.dosage.reps}</dd></>)}
        {item.dosage.sets && (<><dt className="font-semibold">{S.dose.setsLabel}</dt><dd>{item.dosage.sets}</dd></>)}
        {breath && (<><dt className="font-semibold">{S.dose.breathLabel}</dt><dd>{breath}</dd></>)}
        {item.dosage.rest && (<><dt className="font-semibold">{S.dose.restLabel}</dt><dd>{item.dosage.rest} {S.dosage.restUnit[item.dosage.restUnit]}</dd></>)}
        <dt className="font-semibold">{S.dose.tempoLabel}</dt><dd>{S.dosage.tempoLabels[item.dosage.tempo]}</dd>
        {item.dosage.advice && (<><dt className="font-semibold">{S.dose.adviceLabel}</dt><dd>{item.dosage.advice}</dd></>)}
      </dl>
    </section>
  )
}

export function PreviewView() {
  const { plan, dispatch } = usePlan()
  const cardPages = chunk(plan.items, CARDS_PER_PAGE)
  const total = 1 + cardPages.length

  return (
    <div className="print-surface flex-1 bg-muted/50">
      <div className="no-print sticky top-[3.75rem] z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
          <div className="mr-auto flex items-center gap-3">
            <h2 className="text-base font-semibold text-foreground">{S.preview.heading}</h2>
            <Badge tone={plan.items.length === 0 ? "warning" : "primary"}>{S.preview.pageCount(total)}</Badge>
          </div>
          <Checkbox
            id="opt-qr"
            label={S.preview.qrOption}
            checked={plan.settings.printShareQr}
            onChange={(v) => dispatch({ type: "SET_SETTINGS", patch: { printShareQr: v } })}
          />
        </div>
        {plan.items.length === 0 && (
          <p className="mx-auto max-w-7xl px-4 pb-3 text-sm text-warning-foreground">{S.preview.empty}</p>
        )}
      </div>

      <div className="print-pages mx-auto flex w-full max-w-7xl flex-col items-stretch gap-6 px-4 py-6">
        <Page>
          <SchedulePage plan={plan} total={total} />
        </Page>
        {cardPages.map((items, i) => (
          <Page key={items[0].id}>
            <SheetHeader plan={plan} title={S.print.cardsTitle} />
            <div className="flex flex-col gap-3">
              {items.map((it) => (
                <PrintCard key={it.id} item={it} />
              ))}
            </div>
            <PrintFooter page={i + 2} total={total} />
          </Page>
        ))}
        <p className="no-print text-center text-xs text-muted-foreground">{S.preview.printHint}</p>
      </div>
    </div>
  )
}
