"use client"

import { useCallback, useEffect, useState } from "react"
import { nanoid } from "nanoid"
import type { Program as Plan } from "@/lib/types"
import { confirmationCode, decodePlanFromFragment, parseShareHash, type ShareDecodeError } from "@/lib/share"

export type ShareImportState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; plan: Plan; code: string }
  | { status: "error"; error: ShareDecodeError }

/**
 * Plan przekazany linkiem: przy montażu czytamy fragment adresu (nie trafia on
 * na żaden serwer), dekodujemy plan i liczymy kod potwierdzający. Sam odczyt
 * niczego nie zapisuje: decyzję podejmuje odbiorca w oknie wczytywania.
 */
export function useShareImport(): { state: ShareImportState; dismiss: () => void } {
  const [state, setState] = useState<ShareImportState>({ status: "idle" })

  useEffect(() => {
    const fragment = parseShareHash(window.location.hash)
    if (!fragment) return
    let alive = true
    setState({ status: "loading" })

    const run = async () => {
      const result = await decodePlanFromFragment(fragment, nanoid, new Date().toISOString())
      if (!alive) return
      if ("error" in result) {
        setState({ status: "error", error: result.error })
        return
      }
      const code = await confirmationCode(fragment)
      if (!alive) return
      setState({ status: "ready", plan: result.plan, code })
    }

    // Każdy błąd dekodowania (także nieoczekiwany) kończy się komunikatem,
    // nigdy cichym zignorowaniem linku.
    run().catch(() => {
      if (alive) setState({ status: "error", error: "format" })
    })

    return () => {
      alive = false
    }
  }, [])

  /** Zamyka okno i czyści fragment, żeby odświeżenie strony go nie wskrzesiło. */
  const dismiss = useCallback(() => {
    setState({ status: "idle" })
    window.history.replaceState(null, "", window.location.pathname + window.location.search)
  }, [])

  return { state, dismiss }
}
