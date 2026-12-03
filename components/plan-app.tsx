"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { usePlan, type SaveState } from "@/components/plan-provider"
import { Toast } from "@/components/toast"
import { FileMenu } from "@/components/file-menu"
import { Modal } from "@/components/modal"
import { ProgramStep } from "@/components/steps/program-step"
import { SessionsStep } from "@/components/steps/sessions-step"
import { ScheduleStep } from "@/components/steps/schedule-step"
import { PreviewView } from "@/components/preview/preview-view"
import { ShareDialog } from "@/components/share-dialog"
import { ShareImportDialog } from "@/components/share-import-dialog"
import { SafetyDialog } from "@/components/safety-dialog"
import { useShareImport } from "@/components/use-share-import"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import { MonitorSmartphone, Send, ShieldAlert } from "lucide-react"
import { PATIENT_PATH, planHasPositions } from "@/lib/share"
import { formatDMY } from "@/lib/dates"
import type { ProgramSource as PlanSource } from "@/lib/types"
import { S } from "@/lib/strings.pl"
import { formatSavedTime } from "@/lib/storage"
import { cn } from "@/lib/utils"

type StepId = 1 | 2 | 3

// Kroki jak w Karcie: Program -> Sesje i dawkowanie -> Harmonogram, a
// "Podgląd i wydruk" jest czwartą pozycją paska i przełącza widok.
const STEPS: { id: StepId; label: string }[] = [
  { id: 1, label: S.steps.program },
  { id: 2, label: S.steps.sessions },
  { id: 3, label: S.steps.schedule },
]

function IconEye() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}
function IconBack() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

export function PlanApp() {
  const {
    plan,
    dispatch,
    restorable,
    dismissRestore,
    newPlan,
    save,
    loadFile,
    importError,
    clearImportError,
    saveState,
    showToast,
    hasDraftBackup,
    restoreDraft,
  } = usePlan()
  const [step, setStep] = useState<StepId>(1)
  const [view, setView] = useState<"edit" | "preview">("edit")
  const [shareOpen, setShareOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  // Link z planem można otworzyć także tutaj, nie tylko w trybie dyżuru.
  const shareImport = useShareImport()

  const wide = step === 1 || step === 2
  // Program wczytany z linku jest pracą fizjoterapeuty: edytor pokazuje go
  // tylko do odczytu, a zmiany wprowadza autor i wysyła nowy link.
  const readOnly = plan.source?.kind === "link"
  const patientReady = planHasPositions(plan)
  const [safetyOpen, setSafetyOpen] = useState(false)

  // Zmiana widoku/kroku zawsze zaczyna się od góry.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view, step])

  // Wejście z adresu (jak w Karcie): /?krok=2 otwiera krok, /?widok=podglad
  // podgląd wydruku. Parametr znika z adresu, żeby odświeżenie nie cofało.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const krok = Number(params.get("krok"))
    if (krok === 1 || krok === 2 || krok === 3) setStep(krok)
    if (params.get("widok") === "podglad") setView("preview")
    if (params.has("krok") || params.has("widok")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.hash)
    }
  }, [])

  const handlePrint = () => {
    if (view !== "preview") {
      setView("preview")
      setTimeout(() => window.print(), 300)
    } else {
      window.print()
    }
  }

  // Z okna wysyłki prosto do pola nazwy gabinetu w harmonogramie.
  const goToClinicField = () => {
    setShareOpen(false)
    setView("edit")
    setStep(3)
    requestAnimationFrame(() => {
      const field = document.getElementById("program-clinic")
      if (field instanceof HTMLInputElement) field.focus()
    })
  }

  // Pełne przeładowanie: panel pacjenta startuje od czystego stanu.
  const openPatient = () => window.location.assign(PATIENT_PATH)

  const printWithQr = () => {
    setShareOpen(false)
    if (!plan.settings.printShareQr) dispatch({ type: "SET_SETTINGS", patch: { printShareQr: true } })
    setView("preview")
  }

  // Potwierdzenie we własnym oknie zamiast window.confirm (jak w Karcie).
  const [confirmNewOpen, setConfirmNewOpen] = useState(false)
  const handleNewPlan = () => setConfirmNewOpen(true)
  const confirmNewPlan = () => {
    setConfirmNewOpen(false)
    newPlan()
    setStep(1)
    setView("edit")
  }

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) loadFile(file)
    e.target.value = ""
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />

      <header className="no-print sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-2.5">
          <div className="mr-auto flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2}>
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M7 15l3-4 3 3 4-6" />
              </svg>
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-sm font-semibold text-foreground">{S.appName}</h1>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {plan.meta.label ? plan.meta.label : S.appTagline}
              </p>
            </div>
          </div>

          <SaveIndicator state={saveState} updatedAt={plan.updatedAt} onSaveFile={save} />

          {readOnly ? (
            // Program od fizjoterapeuty: z paska zostaje tylko to, co nie zmienia treści.
            <div className="flex items-center gap-2">
              <FileMenu onLoad={() => fileRef.current?.click()} onSave={save} onNew={handleNewPlan} onPatient={openPatient} />
              <Button className="min-h-11 px-3" onClick={handlePrint}>
                <UiIcon name="drukuj" />
                {S.toolbar.print}
              </Button>
            </div>
          ) : view === "edit" ? (
            <div className="flex items-center gap-2">
              <FileMenu onLoad={() => fileRef.current?.click()} onSave={save} onNew={handleNewPlan} onPatient={openPatient} />
              {patientReady && (
                <>
                  <Button
                    variant="outline"
                    className="hidden min-h-11 px-3 sm:inline-flex"
                    title={S.toolbar.patientTitle}
                    onClick={openPatient}
                  >
                    <MonitorSmartphone />
                    {S.toolbar.patient}
                  </Button>
                  <Button
                    variant="outline"
                    className="hidden min-h-11 px-3 sm:inline-flex"
                    title={S.share.actionTitle}
                    onClick={() => setShareOpen(true)}
                  >
                    <Send />
                    {S.share.action}
                  </Button>
                </>
              )}
              <Button className="min-h-11 px-3" onClick={() => setView("preview")}>
                <IconEye />
                <span className="sr-only sm:not-sr-only">{S.toolbar.preview}</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="outline" className="min-h-11 px-3" onClick={() => setView("edit")}>
                <IconBack />
                <span className="sr-only sm:not-sr-only">{S.toolbar.back}</span>
              </Button>
              <Button className="min-h-11 px-3" onClick={handlePrint}>
                <UiIcon name="drukuj" />
                {S.toolbar.print}
              </Button>
            </div>
          )}
        </div>

        {view === "edit" && !readOnly && (
          <div className="hidden border-t border-border bg-background/60 md:block">
            <nav className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto px-4 py-1.5" aria-label={S.steps.nav}>
              {STEPS.map((s) => {
                const active = s.id === step
                const done = s.id < step
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(s.id)}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors",
                      active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                        active
                          ? "bg-primary text-primary-foreground"
                          : done
                            ? "bg-primary/15 text-primary"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {done ? <UiIcon name="gotowe" className="size-3.5" /> : s.id}
                    </span>
                    {s.label}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => setView("preview")}
                className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                  4
                </span>
                {S.steps.preview}
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Pasek przywracania tylko tam, gdzie da się edytować (md+); na telefonie
          zapisany plan i tak otwiera się przez Podgląd karty (audyt UX, U-06). */}
      {restorable && view === "edit" && !readOnly && (
        <Banner
          tone="info"
          className="hidden md:block"
          text={S.restore.title(restorable.time || formatSavedTime(plan.updatedAt))}
          actions={
            <>
              <Button size="sm" variant="ghost" className="min-h-11" onClick={handleNewPlan}>
                {S.restore.fresh}
              </Button>
              <Button size="sm" className="min-h-11" onClick={dismissRestore}>
                {S.restore.continue}
              </Button>
            </>
          }
        />
      )}
      {importError && (
        <Banner
          tone="warning"
          text={importError}
          actions={
            <Button size="sm" variant="ghost" className="min-h-11" onClick={clearImportError}>
              {S.toolbar.close}
            </Button>
          }
        />
      )}

      {readOnly && plan.source ? (
        // Program od fizjoterapeuty: baner z pochodzeniem i od razu wydruk.
        <>
          <ReadOnlyBanner
            source={plan.source}
            preparedBy={plan.meta.clinic}
            onDuty={openPatient}
            onPreview={() => {
              setView("preview")
              window.scrollTo({ top: 0 })
            }}
            onNewPlan={handleNewPlan}
            onRestoreDraft={hasDraftBackup ? restoreDraft : undefined}
          />
          <PreviewView />
        </>
      ) : view === "preview" ? (
        <PreviewView />
      ) : (
        <main className="flex-1">
          <div className="hidden md:block">
            <div className={cn("mx-auto w-full px-4 py-6", wide ? "max-w-7xl" : "max-w-3xl")}>
              {step === 1 && <ProgramStep />}
              {step === 2 && <SessionsStep />}
              {step === 3 && <ScheduleStep />}
              <StepFooter step={step} setStep={setStep} onPreview={() => setView("preview")} />
            </div>
          </div>

          <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center md:hidden">
            <h2 className="text-lg font-semibold text-foreground text-balance">{S.mobile.title}</h2>
            <p className="text-sm leading-6 text-muted-foreground text-pretty">{S.mobile.body}</p>
            <div className="flex flex-col gap-2">
              <Button variant="outline" className="min-h-11" onClick={() => fileRef.current?.click()}>
                <UiIcon name="wczytaj" />
                {S.toolbar.load}
              </Button>
              <Button className="min-h-11" onClick={() => setView("preview")}>
                <IconEye />
                {S.toolbar.preview}
              </Button>
            </div>
          </div>
        </main>
      )}

      <footer className="no-print border-t border-border bg-card px-4 pt-2 pb-16 sm:pr-44 sm:pb-2">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-0.5 text-xs leading-5 text-muted-foreground">
          <p className="text-pretty">{S.disclaimer}</p>
          <p className="text-pretty">{S.placeholderNotice}</p>
          <p>
            {"© "}
            {new Date().getFullYear()} {S.credits.copyright}{" "}
            <a
              href={S.credits.authorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
            >
              {S.credits.author} · {S.credits.authorSite}
            </a>
          </p>
          <p>
            {S.credits.thanks}{" "}
            <a
              href={S.credits.advisorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
            >
              {S.credits.advisor} · {S.credits.advisorSite}
            </a>
          </p>
        </div>
      </footer>

      <button
        type="button"
        onClick={() => setSafetyOpen(true)}
        className="no-print fixed right-4 bottom-4 z-30 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg ring-1 ring-primary/20 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50 motion-reduce:transition-none sm:right-6 sm:bottom-6"
      >
        <ShieldAlert className="size-5" aria-hidden />
        <span>{S.safety.open}</span>
      </button>

      <Modal
        open={confirmNewOpen}
        onClose={() => setConfirmNewOpen(false)}
        title={S.toolbar.newPlan}
        description={S.confirmNew}
        size="sm"
        footer={
          <>
            <Button variant="ghost" className="min-h-11 px-4" onClick={() => setConfirmNewOpen(false)}>
              {S.confirmNewCancel}
            </Button>
            <Button variant="destructive" className="min-h-11 px-4" onClick={confirmNewPlan}>
              {S.confirmNewConfirm}
            </Button>
          </>
        }
      />

      <ShareDialog
        open={shareOpen && !readOnly}
        onClose={() => setShareOpen(false)}
        onFixPatient={goToClinicField}
        onPrintQr={printWithQr}
      />

      <ShareImportDialog state={shareImport.state} onDismiss={shareImport.dismiss} />

      <SafetyDialog open={safetyOpen} onClose={() => setSafetyOpen(false)} />

      <Toast />
    </div>
  )
}

// Wskaźnik autozapisu. Stan "failed" jest widoczny na każdej szerokości
// i ma akcję ratunkową (zapis do pliku); "Zapisano" nie może kłamać (audyt UX, U-05).
function SaveIndicator({
  state,
  updatedAt,
  onSaveFile,
}: {
  state: SaveState
  updatedAt: string
  onSaveFile: () => void
}) {
  if (state === "idle") return null
  if (state === "failed") {
    return (
      <div
        className="flex items-center gap-2 rounded-lg border border-warning-border bg-warning px-2.5 py-1 text-xs text-warning-foreground"
        role="status"
        aria-live="assertive"
      >
        <UiIcon name="ostrzezenie" className="size-4 shrink-0" />
        <span className="sr-only sm:not-sr-only">{S.toolbar.autosaveFailed}</span>
        <button type="button" className="min-h-11 font-semibold underline underline-offset-2" onClick={onSaveFile}>
          {S.toolbar.save}
        </button>
      </div>
    )
  }
  return (
    <p
      className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      role="status"
      aria-live="polite"
    >
      <span
        className={cn(
          "size-1.5 rounded-full transition-colors",
          state === "saving" ? "bg-muted-foreground/50" : "bg-primary",
        )}
        aria-hidden
      />
      {state === "saving" ? S.toolbar.autosaving : S.toolbar.autosaved(formatSavedTime(updatedAt))}
    </p>
  )
}

/**
 * Baner planu wczytanego z linku. Mówi, czyj to plan, kiedy przyszedł i jakim
 * kodem został przyjęty, a potem daje trzy wyjścia: ekran przy łóżku, wydruk
 * i zerwanie z cudzym planem (nowy własny).
 */
function ReadOnlyBanner({
  source,
  preparedBy,
  onDuty,
  onPreview,
  onNewPlan,
  onRestoreDraft,
}: {
  source: PlanSource
  preparedBy: string
  onDuty: () => void
  onPreview: () => void
  onNewPlan: () => void
  onRestoreDraft?: () => void
}) {
  const who = preparedBy.trim() || S.share.readOnlyAuthorFallback
  const when = formatDMY(new Date(source.receivedAt))
  return (
    <section className="no-print border-b border-primary/20 bg-primary/10 px-4 py-3">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-3">
        <p className="mr-auto max-w-prose text-sm leading-6 text-foreground text-pretty">
          {S.share.readOnlyBanner(who, when, source.code)}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button className="min-h-11 px-3" onClick={onDuty}>
            <MonitorSmartphone />
            {S.share.readOnlyPatient}
          </Button>
          <Button variant="outline" className="min-h-11 px-3" onClick={onPreview}>
            <IconEye />
            {S.share.readOnlyPreview}
          </Button>
          {onRestoreDraft && (
            <Button variant="outline" className="min-h-11 px-3" onClick={onRestoreDraft}>
              {S.share.readOnlyRestoreDraft}
            </Button>
          )}
          <Button variant="ghost" className="min-h-11 px-3" onClick={onNewPlan}>
            {S.share.readOnlyNewPlan}
          </Button>
        </div>
      </div>
    </section>
  )
}

function Banner({
  tone,
  text,
  actions,
  className,
}: {
  tone: "info" | "warning"
  text: string
  actions?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "no-print border-b px-4 py-2.5",
        className,
        tone === "warning"
          ? "border-warning-border bg-warning text-warning-foreground"
          : "border-primary/20 bg-primary/10 text-foreground",
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-3">
        <p className="mr-auto text-sm">{text}</p>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

function StepFooter({
  step,
  setStep,
  onPreview,
}: {
  step: StepId
  setStep: (s: StepId) => void
  onPreview: () => void
}) {
  // Po harmonogramie ścieżka prowadzi do podglądu i wydruku.
  const idx = STEPS.findIndex((s) => s.id === step)
  const next = STEPS[idx + 1]
  const prev = idx > 0 ? STEPS[idx - 1] : undefined
  const backLabel = S.toolbar.prev
  return (
    <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
      <Button variant="ghost" className="min-h-11 px-4" disabled={!prev} onClick={() => prev && setStep(prev.id)}>
        <IconBack />
        {backLabel}
      </Button>
      {next ? (
        <Button className="min-h-11 px-4" onClick={() => setStep(next.id)}>
          {S.toolbar.next(next.label)}
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Button>
      ) : (
        <Button className="min-h-11 px-4" onClick={onPreview}>
          <IconEye />
          {S.toolbar.preview}
        </Button>
      )}
    </div>
  )
}
