"use client"

import { useEffect, useRef, useState } from "react"
import QRCode from "qrcode"
import { cn } from "@/lib/utils"

/**
 * Kod QR jako SVG. Markup pochodzi wyłącznie z biblioteki uruchomionej lokalnie
 * na tym urządzeniu (nigdy z treści linku), dlatego można go wstawić jako HTML.
 *
 * Kod liczy się asynchronicznie, więc miejsce na niego jest rezerwowane od razu
 * i układ nie skacze; na białym tle także w ciemnym motywie, bo czytniki QR
 * oczekują ciemnego wzoru na jasnym tle.
 *
 * Dopóki kodu nie ma (liczenie albo porażka), zostaje samo puste miejsce bez
 * `role="img"`: czytnik ekranu nie zapowiada obrazu, którego nie ma. O porażce
 * mówi `onError`, żeby wywołujący pokazał tekst zamiast białego kwadratu.
 */
export function QrCode({
  value,
  size,
  title,
  className,
  onError,
}: {
  value: string
  /** Bok kodu w jednostkach CSS, np. "240px" albo "35mm". */
  size: string
  title: string
  className?: string
  /** Kodu nie da się wygenerować (najczęściej: adres dłuższy niż pojemność QR). */
  onError?: () => void
}) {
  const [svg, setSvg] = useState<string | null>(null)
  // W refie, żeby nowa funkcja przy każdym renderze rodzica nie przeliczała kodu.
  const onErrorRef = useRef(onError)
  useEffect(() => {
    onErrorRef.current = onError
  })

  useEffect(() => {
    let alive = true
    setSvg(null)
    QRCode.toString(value, { type: "svg", errorCorrectionLevel: "M", margin: 1 })
      .then((markup) => {
        if (alive) setSvg(markup)
      })
      .catch(() => {
        if (!alive) return
        setSvg(null)
        onErrorRef.current?.()
      })
    return () => {
      alive = false
    }
  }, [value])

  return (
    <div
      {...(svg ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
      style={{ width: size, height: size }}
      className={cn("shrink-0 bg-white [&>svg]:block [&>svg]:size-full", className)}
      {...(svg ? { dangerouslySetInnerHTML: { __html: svg } } : {})}
    />
  )
}
