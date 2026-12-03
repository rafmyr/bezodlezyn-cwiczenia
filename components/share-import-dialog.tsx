"use client"

import { useEffect, useRef, useState } from "react"
import { usePlan } from "@/components/plan-provider"
import { Modal } from "@/components/modal"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import type { ShareImportState } from "@/components/use-share-import"
import type { Program as Plan } from "@/lib/types"
import { PATIENT_PATH, codeMatches, planHasPositions, shareSummary } from "@/lib/share"
import { formatKey } from "@/lib/dates"
import { backupDraft, saveToStorage } from "@/lib/storage"
import { S } from "@/lib/strings.pl"
import { cn } from "@/lib/utils"


const ERROR_TEXT = {
  format: S.share.errorFormat,
  version: S.share.errorVersion,
  schema: S.share.errorSchema,
} as const

/**
 * Wczytanie planu z linku. Ten sam ekran w edytorze i w panelu pacjenta: odbiorca
 * widzi, czyj to plan i od kogo, a zapis następuje dopiero po wpisaniu kodu
 * potwierdzającego przekazanego osobno.
 */
export function ShareImportDialog({
  state,
  onDismiss,
}: {
  state: ShareImportState
  onDismiss: () => void
}) {
  if (state.status === "idle" || state.status === "loading") return null

  if (state.status === "error") {
    return (
      <Modal
        open
        onClose={onDismiss}
        title={S.share.errorTitle}
        size="sm"
        footer={
          <Button className="min-h-11 px-4" onClick={onDismiss}>
            {S.share.close}
          </Button>
        }
      >
        <p className="text-sm leading-6 text-foreground">{ERROR_TEXT[state.error]}</p>
      </Modal>
    )
  }

  return <ImportReady plan={state.plan} code={state.code} onDismiss={onDismiss} />
}

function ImportReady({
  plan: incoming,
  code,
  onDismiss,
}: {
  plan: Plan
  code: string
  onDismiss: () => void
}) {
  const { plan, replacePlan, showToast } = usePlan()
  const [typed, setTyped] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  // Fokus ustawiamy po oknie: Modal przejmuje go na siebie zaraz po otwarciu
  // (pułapka fokusu), więc atrybut autoFocus na polu sam nie wystarcza.
  useEffect(() => {
    const id = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [])

  const summary = shareSummary(incoming)
  const preparedBy = incoming.meta.clinic.trim() || S.share.importFromUnknown
  const replaces = planHasPositions(plan)
  const cleaned = typed.replace(/[^a-z0-9]/gi, "")
  const matches = codeMatches(typed, code)
  // Komunikat dopiero po wpisaniu pełnego kodu: w trakcie pisania byłby zarzutem.
  const wrong = cleaned.length >= 4 && !matches

  const confirm = () => {
    if (!matches) return
    // Znacznik pochodzenia zostaje na urządzeniu odbiorcy: plan od kogoś innego
    // otwiera się tylko do odczytu, w panelu pacjenta.
    const received: Plan = {
      ...incoming,
      source: { kind: "link", receivedAt: new Date().toISOString(), code },
    }
    // Zapis wprost, bez czekania na autozapis: zaraz po tym przechodzimy do
    // panelu pacjenta i debounce nie zdążyłby zapisać planu. Gdy zapis się nie uda
    // (tryb prywatny, pełny magazyn), nie ruszamy się z miejsca: po przejściu na
    // /pacjent program przepadłby bez śladu, a odbiorca zobaczyłby "Brak planu".
    backupDraft(plan)
    if (!saveToStorage(received)) {
      showToast({ message: S.share.importFailed })
      return
    }
    replacePlan(received)
    showToast({ message: S.share.imported })
    onDismiss()
    // Edytor nie jest miejscem dla cudzego planu: rodzina ma od razu ekran
    // na urządzeniu pacjenta. W panelu pacjenta zostajemy tam, gdzie jesteśmy.
    if (window.location.pathname !== PATIENT_PATH) window.location.assign(PATIENT_PATH)
  }

  return (
    <Modal
      open
      onClose={onDismiss}
      title={S.share.importTitle}
      footer={
        <>
          <Button variant="ghost" className="min-h-11 px-4" onClick={onDismiss}>
            {S.share.importCancel}
          </Button>
          <Button className="min-h-11 px-4" disabled={!matches} onClick={confirm}>
            {S.share.importConfirm}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-base font-semibold text-card-foreground">
            {S.share.importFor(incoming.meta.label)}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">{S.share.importFrom(preparedBy)}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {S.share.importDetails(summary.sessions, summary.items, formatKey(summary.validUntil))}
          </p>
        </div>

        {replaces && (
          <p className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning px-3 py-2.5 text-sm leading-6 text-warning-foreground">
            <UiIcon name="ostrzezenie" className="mt-0.5 size-4 shrink-0" />
            {S.share.importReplace}
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="share-code" className="text-sm font-medium text-foreground">
            {S.share.importCodeLabel}
          </label>
          <input
            id="share-code"
            ref={inputRef}
            type="text"
            value={typed}
            maxLength={8}
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="AB-12"
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? "share-code-error" : "share-code-hint"}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") confirm()
            }}
            className={cn(
              "h-12 w-full max-w-[12rem] rounded-lg border bg-background px-3 text-[22px] font-semibold uppercase tracking-[0.18em] tabular-nums text-foreground outline-none transition-colors placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
              wrong ? "border-destructive" : "border-input",
            )}
          />
          {wrong ? (
            <p id="share-code-error" role="alert" className="text-sm leading-6 text-destructive">
              {S.share.importCodeError}
            </p>
          ) : (
            <p id="share-code-hint" className="text-sm leading-6 text-muted-foreground">
              {S.share.importCodeHint}
            </p>
          )}
        </div>
      </div>
    </Modal>
  )
}
