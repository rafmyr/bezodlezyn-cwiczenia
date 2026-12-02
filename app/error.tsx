"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { clearStorage } from "@/lib/storage"
import { S } from "@/lib/strings.pl"

/**
 * Ekran awaryjny dla błędów w czasie działania (route segment error boundary).
 * Nie kasuje niczego sam: plan w localStorage zostaje, dopóki użytkownik
 * nie wybierze "Zacznij nowy plan".
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const startFresh = () => {
    clearStorage()
    window.location.assign("/")
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-xl font-semibold text-foreground">{S.error.title}</h1>
        <p className="text-sm leading-6 text-muted-foreground text-pretty">{S.error.body}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={reset}>{S.error.retry}</Button>
        <Button variant="outline" onClick={startFresh} title={S.error.resetHint}>
          {S.error.reset}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{S.error.resetHint}</p>

      <details className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">{S.error.details}</summary>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words">
          {error.message}
          {error.digest ? `\n(digest: ${error.digest})` : ""}
        </pre>
      </details>
    </main>
  )
}
