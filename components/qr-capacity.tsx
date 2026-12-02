"use client"

import { usePlan } from "@/components/plan-provider"
import { useShareLink } from "@/components/use-share-link"
import { UiIcon } from "@/components/ui-icon"
import { QR_MAX_URL_LENGTH } from "@/lib/share"
import { S } from "@/lib/strings.pl"
import { cn } from "@/lib/utils"

/** Od jakiego zapełnienia wskaźnik ostrzega. */
const WARN_AT = 0.85

/**
 * Stały wskaźnik pojemności kodu QR (spec 4.2): ile znaków linku zostało do
 * progu z Karty. Liczony z tego samego linku, który wyśle okno "Wyślij program".
 */
export function QrCapacity() {
  const { plan } = usePlan()
  const { link } = useShareLink(plan, plan.items.length > 0)
  const used = link?.url.length ?? 0
  const ratio = used / QR_MAX_URL_LENGTH
  const over = ratio > 1
  const warn = !over && ratio >= WARN_AT
  return (
    <section
      aria-live="polite"
      className={cn(
        "flex flex-col gap-2 rounded-xl border px-4 py-3",
        over || warn ? "border-warning-border bg-warning text-warning-foreground" : "border-border bg-card",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-semibold">{S.qr.title}</span>
        <span className={cn("mr-auto", !(over || warn) && "text-muted-foreground")}>
          {link ? S.qr.used(used, QR_MAX_URL_LENGTH) : plan.items.length > 0 ? S.qr.measuring : S.qr.used(0, QR_MAX_URL_LENGTH)}
        </span>
        {link && !over && <span className="font-medium tabular-nums">{S.qr.left(QR_MAX_URL_LENGTH - used)}</span>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className={cn("h-full rounded-full transition-[width]", over || warn ? "bg-current" : "bg-primary")}
          style={{ width: `${Math.min(100, ratio * 100)}%` }}
        />
      </div>
      {(over || warn) && (
        <p className="flex items-start gap-2 text-sm leading-5">
          <UiIcon name="ostrzezenie" className="mt-0.5 size-4 shrink-0" />
          {over ? S.qr.over : S.qr.warning}
        </p>
      )}
    </section>
  )
}
