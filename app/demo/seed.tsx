"use client"

import { useEffect, useState } from "react"
import { nanoid } from "nanoid"
import { k3Program } from "@/lib/test-fixtures"
import { newEntry } from "@/lib/journal"
import { openJournalStore } from "@/lib/journal-store"
import { saveToStorage } from "@/lib/storage"

export function DemoSeed() {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const run = async () => {
      const program = k3Program()
      saveToStorage(program)
      const store = openJournalStore()
      await store.clear()
      const days: [number, number][] = [
        [1, 8],
        [2, 5],
        [3, 3],
      ]
      for (const [day, count] of days) {
        for (let i = 0; i < count; i++) {
          const it = program.items[i]
          const answer = day === 2 && i === 4 ? "czesciowo" : "wykonano"
          await store.add(
            newEntry({ session: it.session, itemId: it.id, answer, programUpdatedAt: program.updatedAt }, nanoid, new Date(2026, 11, day, 9, i)),
          )
        }
      }
      setDone(true)
    }
    void run()
  }, [])
  return <p id="demo-status">{done ? "ok" : "..."}</p>
}
