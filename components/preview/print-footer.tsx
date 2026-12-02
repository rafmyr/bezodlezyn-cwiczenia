import { S } from "@/lib/strings.pl"

// Stopka każdej drukowanej strony: komunikat bezpieczeństwa i podział
// odpowiedzialności (spec 4.4).
export function PrintFooter({ page, total }: { page: number; total: number }) {
  return (
    <div className="mt-auto border-t border-neutral-400 pt-1.5 text-[8px] leading-snug text-neutral-700">
      <p>
        <span className="font-bold">{S.safety.title}. </span>
        {S.safety.intro} {S.safety.points.join(" ")}{" "}
        <span className="italic">({S.safety.draftTag})</span>
      </p>
      <p className="mt-0.5 flex justify-between gap-4">
        <span>{S.disclaimer}</span>
        <span className="shrink-0 tabular-nums">{S.print.page(page, total)}</span>
      </p>
    </div>
  )
}
