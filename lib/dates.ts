import { addDays, format } from "date-fns"
import { pl } from "date-fns/locale"
import type { DayIndex } from "./types"
import { WEEKDAY_SHORT } from "./strings.pl"

// Daty programu są kluczami YYYY-MM-DD w czasie LOKALNYM urządzenia (nie UTC):
// "ważny do" i dni potwierdzeń mają się zgadzać z kalendarzem pacjenta.

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

/** Data lokalna jako YYYY-MM-DD. */
export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** Klucz YYYY-MM-DD jako data lokalna (południe, żeby zmiana czasu nie przesuwała dnia). */
export function parseDateKey(key: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!m) return new Date(NaN)
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)
}

export function addDaysKey(key: string, days: number): string {
  return dateKey(addDays(parseDateKey(key), days))
}

/** Domyślny okres ważności programu (spec 3.3, wartość robocza). */
export const DEFAULT_VALID_DAYS = 14

export function defaultValidUntil(startDate: string): string {
  return addDaysKey(startDate, DEFAULT_VALID_DAYS)
}

/** Program jest ważny do końca dnia "ważny do" włącznie. */
export function isExpired(validUntil: string, now: Date): boolean {
  return dateKey(now) > validUntil
}

/** 0 = poniedziałek. */
export function weekdayIndex(date: Date): DayIndex {
  return ((date.getDay() + 6) % 7) as DayIndex
}

export function weekdayShort(date: Date): string {
  return WEEKDAY_SHORT[weekdayIndex(date)]
}

export function formatDMY(date: Date): string {
  return format(date, "dd.MM.yyyy", { locale: pl })
}

export function formatKey(key: string): string {
  const d = parseDateKey(key)
  return Number.isNaN(d.getTime()) ? key : formatDMY(d)
}

/** Kolejne klucze dni od `from` do `to` włącznie. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = []
  if (from > to) return out
  let cur = from
  // Bezpiecznik: rok to i tak więcej, niż program kiedykolwiek obejmie.
  for (let i = 0; i < 400 && cur <= to; i++) {
    out.push(cur)
    cur = addDaysKey(cur, 1)
  }
  return out
}
