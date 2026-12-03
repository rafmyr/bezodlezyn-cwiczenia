import type { Program } from "./types"
import { parseProgramJson } from "./programSchema"
import { S } from "./strings.pl"

// Klucze własne (nie Karty): na localhost obie aplikacje dzielą origin.
export const STORAGE_KEY = "pc.program.v1"
export const PREVIEW_FIT_KEY = "pc.preview.fit"
/** Szkic edytora odłożony na bok, gdy na tym urządzeniu przyjęto program z linku. */
export const DRAFT_BACKUP_KEY = "pc.draft.backup.v1"
/** Wszystkie klucze aplikacji w localStorage; czyszczenie urządzenia usuwa każdy z nich. */
export const APP_STORAGE_KEYS = [STORAGE_KEY, PREVIEW_FIT_KEY, DRAFT_BACKUP_KEY]
/** Górna granica pliku programu przy wczytywaniu (2 MB). */
export const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024

// Po "Wyczyść urządzenie" autozapis nie może przywrócić programu, zanim
// strona się przeładuje.
let locked = false

export function lockStorage(): void {
  locked = true
}

export function loadFromStorage(): Program | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const result = parseProgramJson(raw)
    return result.ok ? result.program : null
  } catch {
    return null
  }
}

/** Zwraca false, gdy zapis się nie udał: interfejs mówi to wprost, a nie pokazuje "Zapisano". */
export function saveToStorage(program: Program): boolean {
  if (typeof window === "undefined" || locked) return false
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(program))
    return true
  } catch {
    return false
  }
}

export function clearStorage(): void {
  if (typeof window === "undefined") return
  try {
    // Odłożony szkic zostaje: "Nowy program" na cudzym planie nie może go skasować.
    // Całe urządzenie czyści `clearDevice` z `APP_STORAGE_KEYS`.
    for (const key of APP_STORAGE_KEYS) {
      if (key !== DRAFT_BACKUP_KEY) window.localStorage.removeItem(key)
    }
  } catch {
    // ignore
  }
}

/**
 * Odkłada własny szkic przed przyjęciem programu z linku: fizjoterapeuta,
 * który sprawdza link na swoim urządzeniu, nie traci pracy. Program z linku
 * (z `source`) nigdy nie jest szkicem, więc go nie odkładamy.
 */
export function backupDraft(program: Program): boolean {
  if (typeof window === "undefined" || locked) return false
  if (program.source || program.items.length === 0) return false
  try {
    window.localStorage.setItem(DRAFT_BACKUP_KEY, JSON.stringify(program))
    return true
  } catch {
    return false
  }
}

export function loadDraftBackup(): Program | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(DRAFT_BACKUP_KEY)
    if (!raw) return null
    const result = parseProgramJson(raw)
    return result.ok && !result.program.source ? result.program : null
  } catch {
    return null
  }
}

export function clearDraftBackup(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(DRAFT_BACKUP_KEY)
  } catch {
    // ignore
  }
}

function sanitizeFilename(label: string): string {
  const cleaned = label
    .toLowerCase()
    .replace(/[ąàáâ]/g, "a")
    .replace(/[ćč]/g, "c")
    .replace(/[ęèé]/g, "e")
    .replace(/[ł]/g, "l")
    .replace(/[ńñ]/g, "n")
    .replace(/[óòô]/g, "o")
    .replace(/[śš]/g, "s")
    .replace(/[żź]/g, "z")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return cleaned || "bez-oznaczenia"
}

export function exportProgram(program: Program): void {
  const filename = `program-${sanitizeFilename(program.meta.label)}-${program.meta.startDate}.json`
  const blob = new Blob([JSON.stringify(program, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export type ImportResult = { ok: true; program: Program } | { ok: false; error: string }

export function parseImportedProgram(text: string): ImportResult {
  const result = parseProgramJson(text)
  if (result.ok) return { ok: true, program: result.program }
  return { ok: false, error: S.importErrors[result.error] }
}

export function formatSavedTime(iso: string): string {
  try {
    const d = new Date(iso)
    const dd = String(d.getDate()).padStart(2, "0")
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const min = String(d.getMinutes()).padStart(2, "0")
    return `${dd}.${mm}, ${hh}:${min}`
  } catch {
    return ""
  }
}
