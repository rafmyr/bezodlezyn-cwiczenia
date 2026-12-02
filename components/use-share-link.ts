"use client"

import { useEffect, useState } from "react"
import type { Program as Plan } from "@/lib/types"
import { buildShareUrl, confirmationCode, encodePlanToFragment } from "@/lib/share"

export interface ShareLink {
  fragment: string
  url: string
  code: string
  /** Sam adres aplikacji, bez planu: do przepisania ręcznie, gdy nie ma jak zeskanować kodu. */
  origin: string
}

/**
 * Link z planem i jego kod potwierdzający. Liczone w przeglądarce (kompresja
 * i skrót są asynchroniczne), więc wynik pojawia się po chwili, a `failed`
 * mówi, że urządzenie nie dało rady (brak crypto.subtle na http, stary silnik).
 *
 * Origin bierzemy z NEXT_PUBLIC_APP_URL, jeśli jest ustawiony: wtedy link
 * wysłany z podglądu wdrożenia prowadzi na adres produkcyjny, a nie tymczasowy.
 */
export function useShareLink(plan: Plan, enabled: boolean): { link: ShareLink | null; failed: boolean } {
  const [link, setLink] = useState<ShareLink | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!enabled) {
      setLink(null)
      setFailed(false)
      return
    }
    let alive = true
    const run = async () => {
      const fragment = await encodePlanToFragment(plan)
      const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") || window.location.origin
      const code = await confirmationCode(fragment)
      if (!alive) return
      setLink({ fragment, url: buildShareUrl(origin, fragment), code, origin })
      setFailed(false)
    }
    run().catch(() => {
      if (!alive) return
      setLink(null)
      setFailed(true)
    })
    return () => {
      alive = false
    }
  }, [plan, enabled])

  return { link, failed }
}
