"use client"

import { useState } from "react"
import { QrCode } from "@/components/qr-code"
import { useShareLink } from "@/components/use-share-link"
import { qrFitsUrl, sharePrecheck } from "@/lib/share"
import type { Program as Plan } from "@/lib/types"
import { S } from "@/lib/strings.pl"

/** Bok kodu na papierze. Poniżej 30 mm aparat telefonu ma kłopot z odczytem. */
const QR_PRINT_SIZE = "36mm"

/** Czy kod QR trafi na wydruk. */
export function shareQrEnabled(plan: Plan): boolean {
  return plan.settings.printShareQr && sharePrecheck(plan).ok
}

/**
 * Blok na stronie harmonogramu: ten sam link co w oknie "Wyślij program",
 * w formie kodu QR do zeskanowania aparatem.
 *
 * Wysokość bloku jest stała od pierwszej klatki (kod liczy się asynchronicznie),
 * więc podgląd nie przeskakuje i nie zmienia paginacji. Gdy plan nie mieści się
 * w kodzie QR, blok znika w całości: pusta ramka na papierze jest gorsza niż jej
 * brak, a znikając tylko zwalnia miejsce, więc nic nie wypycha poza stronę.
 */
export function ShareQrBlock({ plan }: { plan: Plan }) {
  const enabled = shareQrEnabled(plan)
  const { link, failed } = useShareLink(plan, enabled)
  // Drugi bezpiecznik obok progu długości adresu.
  const [qrFailed, setQrFailed] = useState(false)

  if (!enabled || failed) return null
  if (link && (!qrFitsUrl(link.url) || qrFailed)) return null

  return (
    <div className="mt-2 flex items-center gap-3 border border-black p-2" style={{ minHeight: "40mm" }}>
      {link ? (
        <QrCode
          value={link.url}
          size={QR_PRINT_SIZE}
          title={S.share.qrAlt}
          onError={() => setQrFailed(true)}
        />
      ) : (
        <div style={{ width: QR_PRINT_SIZE, height: QR_PRINT_SIZE }} aria-hidden />
      )}
      <div className="min-w-0 flex-1 leading-snug">
        <p className="text-[10px] font-bold">{S.share.printHeading}</p>
        <p className="mt-1 text-[12px] font-bold tracking-wide">
          {S.share.printCode(link?.code ?? "")}
        </p>
        {/* Sam adres aplikacji, nie cały link: link ma kilkaset znaków i nikt
            go nie przepisze, a adres pozwala wrócić do aplikacji bez kodu. */}
        <p className="mt-1 text-[8px] text-neutral-700">{link ? S.share.printOrigin(link.origin) : ""}</p>
      </div>
    </div>
  )
}
