import { cn } from "@/lib/utils"

// Zestaw ikon interfejsu z dostarczonego pakietu (public/ui/*.svg).
// Renderujemy je inline, żeby dziedziczyły currentColor i skalowały się
// klasą (size-*). viewBox 0 0 24 24, stroke 2, zaokrąglone końce.
export type UiIconName =
  | "rotacja"
  | "gotowe"
  | "ostrzezenie"
  | "drukuj"
  | "dodaj"
  | "zapisz"
  | "wczytaj"
  | "przeciagnij"
  | "podziel"
  | "scal"
  | "usun"
  | "chevron"

const PATHS: Record<Exclude<UiIconName, "przeciagnij">, string> = {
  chevron: "M9 6L15 12L9 18",
  rotacja: "M20 10A8 8 0 0 0 6 5L3 8M3 3V8H8M4 14A8 8 0 0 0 18 19L21 16M16 16H21V21",
  gotowe: "M5 12L10 17L20 7",
  ostrzezenie: "M12 3L22 21H2ZM12 9V14M12 18H12.01",
  drukuj: "M7 8V3H17V8M7 17H4V8H20V17H17M7 14H17V21H7ZM17 11H17.1",
  dodaj: "M12 5V19M5 12H19",
  zapisz: "M4 3H17L21 7V21H3V3H4M7 3V9H16V3M7 21V14H17V21",
  wczytaj: "M3 20V6H9L12 9H21V20ZM12 17V11M9 14L12 11L15 14",
  podziel: "M12 21V12M12 12L5 5M12 12L19 5M5 10V5H10M14 5H19V10",
  scal: "M5 21V17L12 10L19 17V21M12 10V3M7 8L12 3L17 8",
  usun: "M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17",
}

const DOTS = [
  [9, 5],
  [9, 12],
  [9, 19],
  [15, 5],
  [15, 12],
  [15, 19],
] as const

export function UiIcon({
  name,
  className,
  title,
}: {
  name: UiIconName
  className?: string
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("size-4", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      {name === "przeciagnij" ? (
        DOTS.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1} fill="currentColor" stroke="none" />)
      ) : (
        <path d={PATHS[name]} />
      )}
    </svg>
  )
}
