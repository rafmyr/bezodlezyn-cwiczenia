import { framesFor } from "@/lib/exercises"
import type { ExerciseDef, Side } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Wymiary rysunków zastępczych: atrybuty width/height rezerwują miejsce. */
const FRAME_W = 320
const FRAME_H = 200

/**
 * Rysunek A albo B karty ćwiczenia. Strona prawa: pliki strony prawej, a gdy
 * karta ich nie ma, odbicie lustrzane w CSS (spec 9.5: strona ciała pacjenta).
 */
export function ExerciseFrame({
  exercise,
  side,
  frame,
  className,
  loading,
}: {
  exercise: ExerciseDef
  side: Side | null
  frame: "a" | "b"
  className?: string
  loading?: "eager" | "lazy"
}) {
  const f = framesFor(exercise, side)
  return (
    <img
      src={f[frame]}
      alt=""
      width={FRAME_W}
      height={FRAME_H}
      loading={loading}
      decoding="async"
      draggable={false}
      className={cn("block aspect-[8/5] w-full rounded-lg border border-border bg-white object-contain", className)}
      style={f.flip ? { transform: "scaleX(-1)" } : undefined}
    />
  )
}
