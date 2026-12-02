"use client"

import { usePlan } from "@/components/plan-provider"
import { cn } from "@/lib/utils"

/**
 * Pasek powiadomień. `className` służy do przesunięcia go tam, gdzie nie zasłoni
 * innych elementów: w panelu pacjenta nad dolnym paskiem nawigacji.
 */
export function Toast({ className }: { className?: string }) {
  const { toast, hideToast } = usePlan()
  if (!toast) return null
  return (
    <div className={cn("no-print fixed inset-x-0 bottom-4 z-40 flex justify-center px-4", className)}>
      <div className="flex items-center gap-3 rounded-xl border border-border bg-foreground px-4 py-2.5 text-sm text-background shadow-lg">
        <span>{toast.message}</span>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.()
              hideToast()
            }}
            // 44 px: ten sam próg dotyku co w reszcie aplikacji.
            className="min-h-11 rounded-md bg-background/15 px-3 font-medium text-background transition-colors hover:bg-background/25"
          >
            {toast.actionLabel}
          </button>
        )}
      </div>
    </div>
  )
}
