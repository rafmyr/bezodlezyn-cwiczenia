"use client"

import { useEffect, useRef } from "react"

// Rejestracja service workera (z Karty). Bez interfejsu: komponent tylko
// pilnuje cyklu życia i melduje przez onUpdate, że czeka nowa wersja.
//
// Celowo tylko w produkcji i tylko na /pacjent, bo to jedyny ekran, który ma
// działać bez sieci.

const SW_URL = "/sw.js"
const SW_SCOPE_PREFIX = "/pacjent"

function serviceWorkerAvailable(): boolean {
  return typeof navigator !== "undefined" && "serviceWorker" in navigator
}

/**
 * Przyjmuje czekającą wersję: prosi workera o przejęcie kontroli i przeładowuje
 * stronę, gdy to nastąpi. Wywoływać z reakcji na dotknięcie użytkownika, nigdy
 * samo z siebie: przeładowanie w środku dyżuru ma być świadome.
 */
export function applyUpdate(): void {
  if (!serviceWorkerAvailable()) return
  void navigator.serviceWorker
    .getRegistration(SW_URL)
    .then((registration) => {
      const worker = registration?.waiting ?? registration?.installing ?? null
      if (!worker) {
        window.location.reload()
        return
      }
      let reloaded = false
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloaded) return
        reloaded = true
        window.location.reload()
      })
      worker.postMessage({ type: "SKIP_WAITING" })
    })
    .catch(() => {
      // Brak rejestracji albo zablokowane workery: zostajemy na starej wersji.
    })
}

export function PwaRegister({ onUpdate }: { onUpdate?: () => void }) {
  // Referencja, żeby zmiana funkcji zwrotnej nie rejestrowała workera od nowa.
  const onUpdateRef = useRef(onUpdate)
  onUpdateRef.current = onUpdate

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return
    if (!serviceWorkerAvailable()) return
    if (!window.location.pathname.startsWith(SW_SCOPE_PREFIX)) return

    let cancelled = false
    const notify = () => {
      if (!cancelled) onUpdateRef.current?.()
    }

    // Nowy worker jest ciekawy dopiero wtedy, gdy stroną steruje już stary:
    // przy pierwszej instalacji nie ma czego odświeżać.
    const watch = (worker: ServiceWorker | null) => {
      if (!worker) return
      const check = () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) notify()
      }
      check()
      worker.addEventListener("statechange", check)
    }

    void navigator.serviceWorker
      .register(SW_URL)
      .then((registration) => {
        if (cancelled) return
        if (registration.waiting && navigator.serviceWorker.controller) notify()
        watch(registration.installing)
        registration.addEventListener("updatefound", () => watch(registration.installing))
      })
      .catch(() => {
        // Prywatne okno, brak HTTPS, polityka przeglądarki: aplikacja działa
        // dalej, tylko bez trybu offline.
      })

    return () => {
      cancelled = true
    }
  }, [])

  return null
}

export default PwaRegister
