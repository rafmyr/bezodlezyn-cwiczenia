"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { nanoid } from "nanoid"
import { newEntry, type JournalEntry } from "@/lib/journal"
import { openJournalStore, type JournalStore } from "@/lib/journal-store"

// Potwierdzenia w komponentach (z dziennika dyżuru Karty): jedna lista wpisów
// w pamięci karty, odświeżana po każdej zmianie magazynu.

export interface PatientJournal {
  ready: boolean
  entries: JournalEntry[]
  persistent: boolean
  store: JournalStore
  add: (partial: Omit<JournalEntry, "id" | "at" | "date">) => Promise<JournalEntry | null>
}

export function useJournal(): PatientJournal {
  const store = useMemo(() => openJournalStore(), [])
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [ready, setReady] = useState(false)
  const [persistent, setPersistent] = useState(true)

  useEffect(() => {
    let alive = true
    let issued = 0
    let applied = 0
    const reload = () => {
      const ticket = ++issued
      void store
        .all()
        .then((rows) => {
          if (!alive || ticket < applied) return
          applied = ticket
          setEntries(rows)
          setReady(true)
        })
        .catch(() => {
          if (alive) setReady(true)
        })
    }
    const unsubscribe = store.subscribe(reload)
    void store.persistent().then((p) => {
      if (alive) setPersistent(p)
    })
    reload()
    return () => {
      alive = false
      unsubscribe()
    }
  }, [store])

  const add = useCallback(
    async (partial: Omit<JournalEntry, "id" | "at" | "date">) => {
      const entry = newEntry(partial, nanoid, new Date())
      try {
        await store.add(entry)
        return entry
      } catch {
        return null
      }
    },
    [store],
  )

  return { ready, entries, persistent, store, add }
}
