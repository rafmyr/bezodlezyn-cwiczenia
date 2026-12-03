"use client"

import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState } from "react"
import { nanoid } from "nanoid"
import type { Program as Plan } from "@/lib/types"
import { createEmptyProgram, programReducer, type ProgramAction as PlanAction, type UiAction } from "@/lib/programReducer"
import {
  clearDraftBackup,
  clearStorage,
  exportProgram,
  formatSavedTime,
  loadDraftBackup,
  loadFromStorage,
  MAX_IMPORT_FILE_BYTES,
  parseImportedProgram,
  saveToStorage,
} from "@/lib/storage"
import { S } from "@/lib/strings.pl"

// "failed": zapis w localStorage nie powiódł się; pasek stanu pokazuje to wprost (audyt UX, U-05).
export type SaveState = "idle" | "saving" | "saved" | "failed"

interface ToastState {
  message: string
  actionLabel?: string
  onAction?: () => void
}

interface PlanContextValue {
  plan: Plan
  dispatch: (action: UiAction) => void
  canUndo: boolean
  undo: () => void
  restorable: { time: string } | null
  dismissRestore: () => void
  newPlan: () => void
  save: () => void
  loadFile: (file: File) => void
  /** Podmienia cały plan (import z pliku albo z linku). Zapis idzie autozapisem. */
  replacePlan: (plan: Plan) => void
  /** Na urządzeniu leży szkic odłożony przy przyjęciu programu z linku. */
  hasDraftBackup: boolean
  restoreDraft: () => void
  importError: string | null
  clearImportError: () => void
  saveState: SaveState
  toast: ToastState | null
  showToast: (t: ToastState) => void
  hideToast: () => void
}

interface State {
  plan: Plan
  undo: Plan | null
}

type StateAction = { type: "APPLY"; action: PlanAction } | { type: "UNDO" }

// Akcje, po których pokazujemy pasek "Cofnij" (jednopoziomowe undo).
const UNDOABLE = new Set<PlanAction["type"]>(["REMOVE_ITEM", "INSERT_SCHEME"])

function stateReducer(state: State, a: StateAction): State {
  switch (a.type) {
    case "APPLY": {
      const next = programReducer(state.plan, a.action)
      if (next === state.plan) return state
      const undoable = UNDOABLE.has(a.action.type)
      return { plan: next, undo: undoable ? state.plan : null }
    }
    case "UNDO":
      return state.undo ? { plan: state.undo, undo: null } : state
  }
}

const nowIso = () => new Date().toISOString()

const PlanContext = createContext<PlanContextValue | null>(null)

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(stateReducer, undefined, () => ({
    plan: createEmptyProgram("2000-01-01T12:00:00.000Z"),
    undo: null,
  }))
  const [restorable, setRestorable] = useState<{ time: string } | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [saveState, setSaveState] = useState<SaveState>("idle")
  const hydrated = useRef(false)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Pierwsza realna zmiana w planie oznacza, że użytkownik świadomie
  // kontynuuje pracę, więc baner wznowienia przestaje być potrzebny.
  const dispatch = useCallback((action: UiAction) => {
    const full = { ...action, now: nowIso(), idGen: nanoid } as unknown as PlanAction
    rawDispatch({ type: "APPLY", action: full })
    setRestorable(null)
  }, [])

  // Wczytanie z localStorage po zamontowaniu (bez rozjazdu hydracji).
  useEffect(() => {
    const stored = loadFromStorage()
    if (stored) {
      rawDispatch({ type: "APPLY", action: { type: "IMPORT_PROGRAM", program: stored, now: stored.updatedAt } })
      setRestorable({ time: formatSavedTime(stored.updatedAt) })
    } else {
      rawDispatch({ type: "APPLY", action: { type: "NEW_PROGRAM", now: nowIso(), idGen: nanoid } })
    }
    hydrated.current = true
  }, [])

  // Autozapis z debounce 500 ms.
  useEffect(() => {
    if (!hydrated.current) return
    setSaveState((s) => (s === "failed" ? s : "saving"))
    const t = setTimeout(() => {
      // Pusty program nie trafia na dysk, gdy nic tam nie było: po "Wyczyść
      // urządzenie" i przy pierwszym wejściu urządzenie zostaje bez śladu (K8).
      if (state.plan.items.length === 0 && loadFromStorage() === null) {
        setSaveState("saved")
        return
      }
      setSaveState(saveToStorage(state.plan) ? "saved" : "failed")
    }, 500)
    return () => clearTimeout(t)
  }, [state.plan])

  const showToast = useCallback((t: ToastState) => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast(t)
    toastTimer.current = setTimeout(() => setToast(null), 6000)
  }, [])

  const hideToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast(null)
  }, [])

  const undo = useCallback(() => {
    rawDispatch({ type: "UNDO" })
    hideToast()
  }, [hideToast])

  const dismissRestore = useCallback(() => setRestorable(null), [])

  const newPlan = useCallback(() => {
    clearStorage()
    dispatch({ type: "NEW_PROGRAM" })
    setRestorable(null)
    hideToast()
  }, [dispatch, hideToast])

  const save = useCallback(() => exportProgram(state.plan), [state.plan])

  const [draftBackup, setDraftBackup] = useState<Plan | null>(null)
  useEffect(() => {
    setDraftBackup(loadDraftBackup())
  }, [state.plan.source])

  const restoreDraft = useCallback(() => {
    const draft = loadDraftBackup()
    if (!draft) return
    dispatch({ type: "IMPORT_PROGRAM", program: draft })
    clearDraftBackup()
    setDraftBackup(null)
    setRestorable(null)
  }, [dispatch])

  const replacePlan = useCallback(
    (next: Plan) => {
      dispatch({ type: "IMPORT_PROGRAM", program: next })
      setImportError(null)
      setRestorable(null)
    },
    [dispatch],
  )

  const loadFile = useCallback(
    (file: File) => {
      // Prawdziwy program to kilkadziesiąt KB; większy plik to pomyłka albo
      // próba zablokowania walidacji, więc nie wczytujemy go wcale.
      if (file.size > MAX_IMPORT_FILE_BYTES) {
        setImportError(S.importErrors.tooLarge)
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        const result = parseImportedProgram(String(reader.result))
        if (result.ok) {
          // Program z pliku jest zawsze edytowalny, nawet jeśli plik powstał na
          // urządzeniu, które dostało program linkiem.
          const { source: _fromLink, ...editable } = result.program
          dispatch({ type: "IMPORT_PROGRAM", program: editable })
          setImportError(null)
          setRestorable(null)
        } else {
          setImportError(result.error)
        }
      }
      reader.onerror = () => setImportError(S.importErrors.read)
      reader.readAsText(file)
    },
    [dispatch],
  )

  const value: PlanContextValue = {
    plan: state.plan,
    dispatch,
    canUndo: state.undo !== null,
    undo,
    restorable,
    dismissRestore,
    newPlan,
    save,
    loadFile,
    replacePlan,
    hasDraftBackup: draftBackup !== null,
    restoreDraft,
    importError,
    clearImportError: () => setImportError(null),
    saveState,
    toast,
    showToast,
    hideToast,
  }

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>
}

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext)
  if (!ctx) throw new Error("usePlan must be used within PlanProvider")
  return ctx
}

