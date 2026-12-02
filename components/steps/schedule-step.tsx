"use client"

import { usePlan } from "@/components/plan-provider"
import { Field, SectionCard, TextInput } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { SESSION_IDS } from "@/lib/exercises"
import { defaultValidUntil, formatKey } from "@/lib/dates"
import { itemsOfSession } from "@/lib/programReducer"
import { CLINIC_MAX, LABEL_MAX } from "@/lib/programSchema"
import { S, WEEKDAY_SHORT } from "@/lib/strings.pl"
import type { DayIndex } from "@/lib/types"
import { cn } from "@/lib/utils"

export function ScheduleStep() {
  const { plan, dispatch } = usePlan()
  const { meta } = plan
  const setMeta = (patch: Partial<typeof meta>) => dispatch({ type: "SET_META", patch })
  const toggleDay = (d: DayIndex) =>
    setMeta({
      weekdays: meta.weekdays.includes(d)
        ? meta.weekdays.filter((x) => x !== d)
        : ([...meta.weekdays, d].sort() as DayIndex[]),
    })
  const isDefault = meta.validUntil === defaultValidUntil(meta.startDate)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{S.schedule.heading}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{S.schedule.subheading}</p>
      </div>

      <SectionCard>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={S.schedule.label} hint={S.schedule.labelHint} htmlFor="program-label">
            <TextInput
              id="program-label"
              value={meta.label}
              maxLength={LABEL_MAX}
              onChange={(e) => setMeta({ label: e.target.value })}
            />
          </Field>
          <Field label={S.schedule.clinic} hint={S.schedule.clinicHint} htmlFor="program-clinic">
            <TextInput
              id="program-clinic"
              value={meta.clinic}
              maxLength={CLINIC_MAX}
              onChange={(e) => setMeta({ clinic: e.target.value })}
            />
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{S.schedule.preparedAt(formatKey(meta.preparedAt))}</p>
      </SectionCard>

      <SectionCard>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={S.schedule.startDate} htmlFor="start-date">
            <TextInput
              id="start-date"
              type="date"
              value={meta.startDate}
              onChange={(e) => e.target.value && setMeta({ startDate: e.target.value })}
            />
          </Field>
          <Field label={S.schedule.validUntil} hint={S.schedule.validUntilHint} htmlFor="valid-until">
            <TextInput
              id="valid-until"
              type="date"
              min={meta.startDate}
              value={meta.validUntil}
              onChange={(e) => e.target.value && setMeta({ validUntil: e.target.value })}
            />
          </Field>
        </div>
        {!isDefault && (
          <Button
            variant="outline"
            className="mt-3 min-h-11"
            onClick={() => setMeta({ validUntil: defaultValidUntil(meta.startDate) })}
          >
            {S.schedule.validUntilDefault}
          </Button>
        )}
      </SectionCard>

      <SectionCard title={S.schedule.weekdays} description={S.schedule.weekdaysHint}>
        <div className="flex flex-wrap gap-2" role="group" aria-label={S.schedule.weekdays}>
          {WEEKDAY_SHORT.map((name, i) => {
            const d = i as DayIndex
            const on = meta.weekdays.includes(d)
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => toggleDay(d)}
                className={cn(
                  "min-h-11 min-w-14 rounded-lg border px-3 text-sm font-medium transition-colors",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted",
                )}
              >
                {name}
              </button>
            )
          })}
        </div>
      </SectionCard>

      <SectionCard title={S.schedule.times} description={S.schedule.timesHint}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SESSION_IDS.map((s) => {
            const n = itemsOfSession(plan, s).length
            return (
              <Field key={s} label={S.sessions.names[s]} hint={n > 0 ? S.sessions.count(n) : S.schedule.sessionEmpty} htmlFor={`time-${s}`}>
                <TextInput
                  id={`time-${s}`}
                  type="time"
                  value={plan.sessionTimes[s]}
                  className={cn(n === 0 && "opacity-60")}
                  onChange={(e) => e.target.value && dispatch({ type: "SET_SESSION_TIME", session: s, time: e.target.value })}
                />
              </Field>
            )
          })}
        </div>
      </SectionCard>
    </div>
  )
}
