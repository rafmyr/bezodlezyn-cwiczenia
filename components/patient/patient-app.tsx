"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { BarChart3, CalendarCheck, CheckCircle2, ShieldAlert, Smartphone } from "lucide-react"
import { usePlan } from "@/components/plan-provider"
import { Toast } from "@/components/toast"
import { Modal } from "@/components/modal"
import { PwaRegister, applyUpdate } from "@/components/pwa-register"
import { ShareImportDialog } from "@/components/share-import-dialog"
import { useShareImport } from "@/components/use-share-import"
import { SafetyDialog } from "@/components/safety-dialog"
import { SafetyMessage } from "@/components/safety-message"
import { ExercisePlayer } from "@/components/patient/exercise-player"
import { useJournal } from "@/components/patient/use-journal"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import { dateKey, formatKey, isExpired } from "@/lib/dates"
import { clearDevice } from "@/lib/device"
import { isProgramDay, sessionProgress, sessionsOfProgram, summarize, type Answer } from "@/lib/journal"
import { planHasPositions } from "@/lib/share"
import { loadFromStorage } from "@/lib/storage"
import { S } from "@/lib/strings.pl"
import type { Program, SessionId } from "@/lib/types"
import { cn } from "@/lib/utils"

type View = "today" | "summary" | "safety" | "device"

/**
 * Panel pacjenta (odpowiednik trybu dyżuru Karty): Dziś, karta ćwiczenia
 * z potwierdzeniem, podsumowanie, komunikat bezpieczeństwa i czyszczenie
 * urządzenia. Program i potwierdzenia zostają tylko na tym urządzeniu.
 */
export function PatientApp() {
  const { plan, loadFile, importError, clearImportError, showToast } = usePlan()
  const [view, setView] = useState<View>("today")
  const [boot, setBoot] = useState<{ hadStoredPlan: boolean } | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [running, setRunning] = useState<{ session: SessionId; index: number } | null>(null)
  const [finished, setFinished] = useState(false)
  const [safetyOpen, setSafetyOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const saving = useRef(false)
  const shareImport = useShareImport()
  const journal = useJournal()

  useEffect(() => {
    setBoot({ hadStoredPlan: loadFromStorage() !== null })
    setNow(new Date())
    // /pacjent?sesja=poranna otwiera od razu pierwszą kartę sesji (np. z przypomnienia).
    const params = new URLSearchParams(window.location.search)
    const sesja = params.get("sesja")
    if (sesja === "poranna" || sesja === "zasadnicza" || sesja === "wieczorna" || sesja === "dodatkowa") {
      setRunning({ session: sesja, index: 0 })
      window.history.replaceState(null, "", window.location.pathname + window.location.hash)
    }
    // Zegar co minutę: "Dziś" i "ważny do" przechodzą przez północ same.
    const t = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(t)
  }, [])

  const today = dateKey(now)
  const sessions = useMemo(() => sessionsOfProgram(plan), [plan])
  const ready = planHasPositions(plan)
  const expired = isExpired(plan.meta.validUntil, now)

  const answer = useCallback(
    async (value: Answer) => {
      if (!running || saving.current) return
      const s = sessions.find((x) => x.session === running.session)
      const item = s?.items[running.index]
      if (!s || !item) return
      saving.current = true
      const entry = await journal
        .add({ session: s.session, itemId: item.id, answer: value, programUpdatedAt: plan.updatedAt })
        .finally(() => {
          saving.current = false
        })
      if (!entry) {
        showToast({ message: S.patient.saveFailed })
        return
      }
      showToast({ message: S.patient.saved[value] })
      if (running.index + 1 < s.items.length) {
        setRunning({ session: s.session, index: running.index + 1 })
      } else {
        setRunning(null)
        setFinished(true)
      }
    },
    [journal, plan.updatedAt, running, sessions, showToast],
  )

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) loadFile(file)
    e.target.value = ""
  }

  const runningSession = running ? sessions.find((s) => s.session === running.session) : undefined
  const runningItem = runningSession?.items[running?.index ?? 0]

  return (
    <div className="duty-screen flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <PwaRegister
        onUpdate={() => showToast({ message: S.patient.updateAvailable, actionLabel: S.patient.updateAction, onAction: applyUpdate })}
      />
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />

      <TopBar plan={plan} ready={ready} onSafety={() => setSafetyOpen(true)} />

      {ready && expired && (
        <div role="alert" className="no-print flex items-start gap-3 border-b border-duty-overdue-border bg-duty-overdue px-4 py-3 text-duty-overdue-foreground">
          <UiIcon name="ostrzezenie" className="mt-1 size-5 shrink-0" />
          <div>
            <p className="text-lg font-semibold">{S.patient.expiredTitle}</p>
            <p className="text-base leading-6">{S.patient.expiredBody(formatKey(plan.meta.validUntil))}</p>
          </div>
        </div>
      )}
      {!journal.persistent && (
        <p className="no-print border-b border-warning-border bg-warning px-4 py-2 text-sm text-warning-foreground">
          {S.patient.storageUnavailable}
        </p>
      )}
      {importError && (
        <div className="no-print flex items-center gap-3 border-b border-warning-border bg-warning px-4 py-2">
          <p className="mr-auto text-sm text-warning-foreground">{importError}</p>
          <Button variant="ghost" className="min-h-11 px-4 text-sm" onClick={clearImportError}>
            {S.toolbar.close}
          </Button>
        </div>
      )}

      {boot === null ? (
        <p className="flex flex-1 items-center justify-center text-base text-muted-foreground">{S.patient.loading}</p>
      ) : !ready ? (
        <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <h2 className="text-2xl font-semibold text-foreground text-balance">{S.patient.noPlanTitle}</h2>
          <p className="max-w-xl text-base leading-7 text-muted-foreground text-pretty">{S.patient.noPlanBody}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button className="min-h-16 px-6 text-lg" onClick={() => fileRef.current?.click()}>
              {S.patient.loadFile}
            </Button>
            <Button variant="outline" className="min-h-16 px-6 text-lg" onClick={() => window.location.assign("/")}>
              {S.patient.openEditor}
            </Button>
          </div>
        </section>
      ) : running && runningSession && runningItem ? (
        <ExercisePlayer
          key={runningItem.id}
          item={runningItem}
          index={running.index}
          total={runningSession.items.length}
          onAnswer={(a) => void answer(a)}
          onBack={() => setRunning(null)}
        />
      ) : view === "today" ? (
        <TodayView
          plan={plan}
          today={today}
          sessions={sessions}
          entries={journal.entries}
          onStart={(session) => {
            const progress = sessionProgress(plan, journal.entries, today, session)
            const s = sessions.find((x) => x.session === session)
            // Zaczynamy od pierwszego niepotwierdzonego ćwiczenia; po całej sesji od początku.
            const answered = new Set(
              journal.entries.filter((e) => e.date === today && e.session === session).map((e) => e.itemId),
            )
            const firstOpen = s ? s.items.findIndex((it) => !answered.has(it.id)) : 0
            setRunning({ session, index: progress.answered >= progress.total || firstOpen < 0 ? 0 : firstOpen })
          }}
        />
      ) : view === "summary" ? (
        <SummaryView plan={plan} now={now} entries={journal.entries} />
      ) : view === "safety" ? (
        <section className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl px-4 py-6">
            <h2 className="mb-4 text-2xl font-semibold">{S.safety.title}</h2>
            <SafetyMessage large />
          </div>
        </section>
      ) : (
        <DeviceView
          onClear={async () => {
            await clearDevice(journal.store, typeof window === "undefined" ? null : window.localStorage)
            window.location.assign("/pacjent")
          }}
        />
      )}

      {!running && <BottomBar view={view} onView={setView} />}

      <p className="no-print border-t border-border bg-card px-4 py-1.5 text-center text-[13px] text-muted-foreground">
        {S.patient.footer}
      </p>

      <Modal
        open={finished}
        onClose={() => setFinished(false)}
        title={S.patient.sessionFinished}
        size="sm"
        footer={
          <Button className="min-h-14 px-6 text-base" onClick={() => setFinished(false)}>
            {S.patient.backToToday}
          </Button>
        }
      >
        <p className="flex items-start gap-3 text-base leading-7">
          <CheckCircle2 className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
          {S.patient.sessionFinishedBody}
        </p>
      </Modal>

      <SafetyDialog open={safetyOpen} onClose={() => setSafetyOpen(false)} large />
      <ShareImportDialog state={shareImport.state} onDismiss={shareImport.dismiss} />
      <Toast className="bottom-[7.5rem]" />
    </div>
  )
}

function TopBar({ plan, ready, onSafety }: { plan: Program; ready: boolean; onSafety: () => void }) {
  return (
    <header className="no-print border-b border-border bg-card px-4 py-2">
      <div className="flex items-center gap-3">
        <div className="mr-auto min-w-0">
          <h1 className="truncate text-xl font-semibold text-foreground">{plan.meta.label || S.patient.fallbackLabel}</h1>
          {ready && (
            <p className="truncate text-sm text-muted-foreground">
              {plan.meta.clinic ? `${S.patient.from(plan.meta.clinic)} · ` : ""}
              {S.patient.validUntil(formatKey(plan.meta.validUntil))}
            </p>
          )}
        </div>
        <Button variant="outline" className="min-h-12 shrink-0 px-3 text-base" onClick={onSafety}>
          <ShieldAlert className="size-5" aria-hidden />
          <span className="sr-only sm:not-sr-only">{S.safety.open}</span>
        </Button>
      </div>
    </header>
  )
}

function TodayView({
  plan,
  today,
  sessions,
  entries,
  onStart,
}: {
  plan: Program
  today: string
  sessions: ReturnType<typeof sessionsOfProgram>
  entries: Parameters<typeof sessionProgress>[1]
  onStart: (session: SessionId) => void
}) {
  // Po terminie "ważny do" panel tylko ostrzega (baner u góry), sesje zostają dostępne.
  const expired = today > plan.meta.validUntil
  const active = expired ? isProgramDay({ ...plan, meta: { ...plan.meta, validUntil: today } }, today) : isProgramDay(plan, today)
  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 py-4">
        <h2 className="text-2xl font-semibold">
          {S.patient.todayTitle} <span className="text-lg font-normal text-muted-foreground">{formatKey(today)}</span>
        </h2>
        {!active && (
          <p className="rounded-xl border border-border bg-muted/60 p-4 text-base text-muted-foreground">
            {today < plan.meta.startDate ? S.patient.notStarted(formatKey(plan.meta.startDate)) : S.patient.noSessionsToday}
          </p>
        )}
        {sessions.map((s) => {
          const p = sessionProgress(plan, entries, today, s.session)
          const complete = p.answered >= p.total
          return (
            <article
              key={s.session}
              className={cn(
                "flex items-center gap-4 rounded-2xl border p-4 shadow-sm",
                complete ? "border-primary/30 bg-primary/5" : "border-border bg-card",
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium tabular-nums text-muted-foreground">{s.time}</p>
                <h3 className="text-xl font-semibold text-foreground">{S.sessions.names[s.session]}</h3>
                <p className="text-base text-muted-foreground">
                  {S.sessions.count(s.items.length)} · {S.patient.sessionProgress(p.done, p.total)} {S.patient.sessionDone}
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(p.answered / Math.max(1, p.total)) * 100}%` }} />
                </div>
              </div>
              <Button
                variant={complete ? "outline" : "default"}
                className="min-h-14 shrink-0 px-5 text-base"
                disabled={!active}
                onClick={() => onStart(s.session)}
              >
                {complete ? S.patient.sessionRepeat : p.answered > 0 ? S.patient.sessionContinue : S.patient.sessionStart}
              </Button>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function SummaryView({ plan, now, entries }: { plan: Program; now: Date; entries: Parameters<typeof summarize>[1] }) {
  const sum = useMemo(() => summarize(plan, entries, now), [plan, entries, now])
  const tiles: [string, number][] = [
    [S.patient.summaryPlanned, sum.planned],
    [S.patient.summaryDone, sum.done],
    [S.patient.summaryPartial, sum.partial],
    [S.patient.summarySkipped, sum.skipped],
    [S.patient.summaryMissing, sum.missing],
  ]
  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4">
        <div>
          <h2 className="text-2xl font-semibold">{S.patient.summaryTitle}</h2>
          <p className="text-base text-muted-foreground">{S.patient.summaryIntro}</p>
        </div>
        {sum.percentDone === null ? (
          <p className="rounded-xl border border-border bg-muted/60 p-4 text-base text-muted-foreground">{S.patient.summaryEmpty}</p>
        ) : (
          <>
            <div className="flex items-baseline gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
              <span className="text-[56px] font-bold leading-none tabular-nums text-primary">{sum.percentDone}%</span>
              <span className="text-lg text-muted-foreground">{S.patient.summaryPercent}</span>
            </div>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {tiles.map(([k, v]) => (
                <div key={k} className="rounded-xl bg-muted/60 p-3">
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <table className="w-full text-base">
              <caption className="mb-2 text-left text-lg font-semibold">{S.patient.summaryDays}</caption>
              <tbody>
                {sum.days.map((d) => (
                  <tr key={d.date} className="border-t border-border">
                    <td className="py-2 tabular-nums">{formatKey(d.date)}</td>
                    <td className="py-2 text-right tabular-nums">{S.patient.dayRow(d.done, d.planned)}</td>
                    <td className="w-32 py-2 pl-3">
                      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(d.done / Math.max(1, d.planned)) * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <p className="text-sm text-muted-foreground">{S.patient.summaryScope}</p>
      </div>
    </section>
  )
}

function DeviceView({ onClear }: { onClear: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6">
        <h2 className="text-2xl font-semibold">{S.patient.deviceTitle}</h2>
        <p className="text-base leading-7 text-muted-foreground">{S.patient.deviceBody}</p>
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
          <Button variant="destructive" className="min-h-14 self-start px-5 text-base" onClick={() => setOpen(true)}>
            <UiIcon name="usun" className="size-5" />
            {S.patient.clearAction}
          </Button>
          <p className="text-sm text-muted-foreground">{S.patient.clearHint}</p>
        </div>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={S.patient.clearTitle}
        description={S.patient.clearBody}
        size="sm"
        footer={
          <>
            <Button variant="ghost" className="min-h-14 px-5 text-base" onClick={() => setOpen(false)}>
              {S.patient.clearCancel}
            </Button>
            <Button
              variant="destructive"
              className="min-h-14 px-5 text-base"
              onClick={() => {
                setOpen(false)
                void onClear()
              }}
            >
              {S.patient.clearConfirm}
            </Button>
          </>
        }
      />
    </section>
  )
}

const TAB_BASE =
  "relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl px-2 py-1.5 text-sm transition-colors"
const TAB_ACTIVE = "bg-primary/10 font-semibold text-primary"
const TAB_IDLE = "text-muted-foreground hover:bg-muted hover:text-foreground"

function BottomBar({ view, onView }: { view: View; onView: (v: View) => void }) {
  const tabs: { id: View; label: string; icon: React.ReactNode }[] = [
    { id: "today", label: S.patient.tabToday, icon: <CalendarCheck className="size-6" aria-hidden /> },
    { id: "summary", label: S.patient.tabSummary, icon: <BarChart3 className="size-6" aria-hidden /> },
    { id: "safety", label: S.patient.tabSafety, icon: <ShieldAlert className="size-6" aria-hidden /> },
    { id: "device", label: S.patient.tabDevice, icon: <Smartphone className="size-6" aria-hidden /> },
  ]
  return (
    <nav className="no-print flex items-stretch gap-2 border-t border-border bg-card px-2 py-2 sm:px-4">
      {tabs.map((tab) => {
        const active = view === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onView(tab.id)}
            className={cn(TAB_BASE, active ? TAB_ACTIVE : TAB_IDLE)}
          >
            {active && <span aria-hidden className="absolute inset-x-4 top-0 h-1 rounded-b-full bg-primary" />}
            {tab.icon}
            {tab.label}
          </button>
        )
      })}
    </nav>
  )
}
