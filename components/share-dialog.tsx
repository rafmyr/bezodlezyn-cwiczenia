"use client"

import { useEffect, useRef, useState } from "react"
import { Copy, Printer, Share2 } from "lucide-react"
import { usePlan } from "@/components/plan-provider"
import { Modal } from "@/components/modal"
import { QrCode } from "@/components/qr-code"
import { useShareLink } from "@/components/use-share-link"
import { Button } from "@/components/ui/button"
import { UiIcon } from "@/components/ui-icon"
import { qrFitsUrl, sharePrecheck } from "@/lib/share"
import { S } from "@/lib/strings.pl"

/**
 * Okno "Wyślij program" (z Karty): jeden link z całym programem za "#", ten sam
 * link jako kod QR i kod potwierdzający do przekazania osobno. Oznaczenie
 * programu jest opcjonalne (spec 9.3), więc wysyłkę blokuje tylko pusty program.
 */
export function ShareDialog({
  open,
  onClose,
  onFixPatient,
  onPrintQr,
}: {
  open: boolean
  onClose: () => void
  /** Zamyka okno i prowadzi do harmonogramu (pole nazwy gabinetu). */
  onFixPatient: () => void
  /** Zamyka okno i otwiera podgląd wydruku z włączonym kodem QR. */
  onPrintQr: () => void
}) {
  const { plan, showToast } = usePlan()
  const precheck = sharePrecheck(plan)
  const { link, failed } = useShareLink(plan, open && precheck.ok)
  const linkRef = useRef<HTMLInputElement>(null)
  const [canShare, setCanShare] = useState(false)
  // Drugi bezpiecznik obok progu długości: gdyby biblioteka odmówiła z innego
  // powodu, i tak pokazujemy tekst zamiast pustego kwadratu.
  const [qrFailed, setQrFailed] = useState(false)
  useEffect(() => {
    setQrFailed(false)
  }, [link?.url])

  // Plan dłuższy niż pojemność kodu QR: zostaje sam link. Wiadomo to od razu,
  // bez czekania na bibliotekę, więc nie rezerwujemy miejsca na kod.
  const qrTooBig = link !== null && (!qrFitsUrl(link.url) || qrFailed)

  // navigator.share jest tylko na części urządzeń; sprawdzamy po zamontowaniu,
  // żeby serwer i przeglądarka wyrenderowały to samo.
  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function")
  }, [])

  const copy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link.url)
      showToast({ message: S.share.copied })
    } catch {
      linkRef.current?.select()
      showToast({ message: S.share.copyFailed })
    }
  }

  const systemShare = async () => {
    if (!link) return
    try {
      await navigator.share({ title: S.share.forPatient(plan.meta.label), url: link.url })
    } catch {
      // Anulowanie udostępniania przez użytkownika nie jest błędem.
    }
  }

  if (!precheck.ok) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title={S.share.title}
        size="sm"
        footer={
          <>
            <Button variant="ghost" className="min-h-11 px-4" onClick={onClose}>
              {S.share.close}
            </Button>
          </>
        }
      >
        <p className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning px-3 py-2.5 text-sm leading-6 text-warning-foreground">
          <UiIcon name="ostrzezenie" className="mt-0.5 size-4 shrink-0" />
          {S.share.blockedEmpty}
        </p>
      </Modal>
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={S.share.title}
      footer={
        <>
          <Button variant="ghost" className="min-h-11 px-4" onClick={onClose}>
            {S.share.close}
          </Button>
          {/* Bez kodu QR nie ma czego drukować: karta wyszłaby z pustą ramką. */}
          {!qrTooBig && (
            <Button variant="outline" className="min-h-11 px-4" onClick={onPrintQr}>
              <Printer className="size-4" aria-hidden />
              {S.share.printQr}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-base font-semibold text-card-foreground">{S.share.forPatient(plan.meta.label)}</p>
          {plan.meta.clinic.trim() ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{S.share.preparedBy(plan.meta.clinic)}</p>
          ) : (
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {S.share.preparedByMissing}{" "}
              <button
                type="button"
                onClick={onFixPatient}
                // min-h-11 jak przy pozostałych przyciskach-linkach w edytorze:
                // cel dotykowy nie schodzi poniżej 44 px.
                className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {S.share.preparedByAction}
              </button>
            </p>
          )}
        </div>

        {failed ? (
          <p className="rounded-lg border border-warning-border bg-warning px-3 py-2.5 text-sm text-warning-foreground">
            {S.share.failed}
          </p>
        ) : (
          <>
            {qrTooBig ? (
              <p className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning px-3 py-2.5 text-sm leading-6 text-warning-foreground">
                <UiIcon name="ostrzezenie" className="mt-0.5 size-4 shrink-0" />
                {S.share.qrTooBig}
              </p>
            ) : (
              <div className="flex flex-col items-center gap-2">
                {/* Miejsce na kod jest zarezerwowane od pierwszej klatki: bez skoku
                    układu, gdy gotowy SVG wchodzi na swoje miejsce. */}
                <div className="rounded-xl border border-border bg-white p-2">
                  {link ? (
                    <QrCode
                      value={link.url}
                      size="240px"
                      title={S.share.qrAlt}
                      onError={() => setQrFailed(true)}
                    />
                  ) : (
                    <div className="size-60" aria-hidden />
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{link ? S.share.qrHint : S.share.preparing}</p>
              </div>
            )}

            <div className="flex flex-col items-center gap-1.5 rounded-xl bg-muted/60 px-4 py-3">
              <p className="text-sm font-medium text-foreground">{S.share.codeLabel}</p>
              <p className="text-[32px] font-bold leading-none tracking-[0.12em] tabular-nums text-foreground">
                {link ? link.code : " "}
              </p>
              <p className="max-w-prose text-center text-sm leading-6 text-muted-foreground text-pretty">
                {S.share.codeHint}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="share-url" className="text-sm font-medium text-foreground">
                {S.share.linkLabel}
              </label>
              <input
                id="share-url"
                ref={linkRef}
                type="text"
                readOnly
                value={link?.url ?? ""}
                onFocus={(e) => e.currentTarget.select()}
                className="h-11 w-full select-all rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25"
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="min-h-11 px-4" disabled={!link} onClick={() => void copy()}>
                  <Copy className="size-4" aria-hidden />
                  {S.share.copy}
                </Button>
                {canShare && (
                  <Button
                    variant="outline"
                    className="min-h-11 px-4"
                    disabled={!link}
                    onClick={() => void systemShare()}
                  >
                    <Share2 className="size-4" aria-hidden />
                    {S.share.systemShare}
                  </Button>
                )}
              </div>
            </div>
          </>
        )}

        <p className="text-sm leading-6 text-muted-foreground text-pretty">{S.share.privacy}</p>
      </div>
    </Modal>
  )
}
