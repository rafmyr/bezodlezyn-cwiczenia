"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

// Szerokości stron A4 w px CSS (96 dpi): 297mm i 210mm.
const PAGE_WIDTH_PX = { landscape: 1122.5, portrait: 793.7 } as const

// Skaluje stronę A4 tak, żeby mieściła się w szerokości kontenera. Na
// ekranie to tylko transform; w druku (@media print) skalowanie jest
// wyłączone w globals.css, więc PDF ma prawdziwy rozmiar A4.
// fit = false: skala 1 (rozmiar rzeczywisty), a strona szersza od okna
// przewija się w poziomie w swoim własnym pudełku, nie całą stroną aplikacji.
export function ScaledPage({
  orientation,
  fit,
  children,
}: {
  orientation: "landscape" | "portrait"
  fit: boolean
  children: ReactNode
}) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [pageHeight, setPageHeight] = useState<number | null>(null)

  useEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return

    const measure = () => {
      const available = outer.clientWidth
      const natural = PAGE_WIDTH_PX[orientation]
      setScale(fit ? Math.min(1, available / natural) : 1)
      setPageHeight(inner.offsetHeight)
    }
    measure()

    const ro = new ResizeObserver(measure)
    ro.observe(outer)
    ro.observe(inner)
    return () => ro.disconnect()
  }, [orientation, fit])

  const natural = PAGE_WIDTH_PX[orientation]

  return (
    <div ref={outerRef} className={cn("scaled-page-outer w-full", !fit && "overflow-x-auto")}>
      <div
        className="scaled-page-frame mx-auto"
        style={{
          width: natural * scale,
          height: pageHeight !== null ? pageHeight * scale : undefined,
        }}
      >
        <div
          ref={innerRef}
          className="scaled-page-inner origin-top-left"
          style={{ width: natural, transform: `scale(${scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
