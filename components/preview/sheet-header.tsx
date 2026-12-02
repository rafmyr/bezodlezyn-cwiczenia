import { formatKey } from "@/lib/dates"
import { S, WEEKDAY_SHORT } from "@/lib/strings.pl"
import type { Program } from "@/lib/types"

// Wspólny nagłówek stron wydruku: oznaczenie, gabinet, daty, dni tygodnia.
export function SheetHeader({ plan, title }: { plan: Program; title: string }) {
  const { meta } = plan
  const days = meta.weekdays.length === 7 ? S.print.allWeek : meta.weekdays.map((d) => WEEKDAY_SHORT[d]).join(", ")
  return (
    <div className="mb-3 border-b-2 border-black pb-2">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[15px] font-extrabold uppercase tracking-tight text-black">{title}</h1>
          {meta.clinic && <p className="text-[11px] font-semibold text-black">{meta.clinic}</p>}
        </div>
        <div className="text-right text-[10px] leading-tight text-black">
          {meta.label && (
            <div>
              <span className="font-semibold">{S.print.label}: </span>
              {meta.label}
            </div>
          )}
          <div className="tabular-nums">
            <span className="font-semibold">{S.print.range}: </span>
            {S.print.rangeValue(formatKey(meta.startDate), formatKey(meta.validUntil))}
          </div>
          <div>
            <span className="font-semibold">{S.print.weekdays}: </span>
            {days || S.print.none}
          </div>
          <div>
            <span className="font-semibold">{S.print.preparedAt}: </span>
            {formatKey(meta.preparedAt)}
          </div>
        </div>
      </div>
    </div>
  )
}
